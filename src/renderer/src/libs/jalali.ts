const DIV = (a: number, b: number) => Math.trunc(a / b)
const MOD = (a: number, b: number) => a - Math.trunc(a / b) * b

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324,
  2394, 2456, 3178
]

interface JalCalResult {
  leap: number
  gy: number
  march: number
}

function jalCal(jy: number): JalCalResult {
  const bl = BREAKS.length
  const gy = jy + 621
  let leapJ = -14
  let jp = BREAKS[0]
  let jm = 0
  let jump = 0
  let n = 0
  let leap = 0

  if (jy < jp || jy >= BREAKS[bl - 1]) {
    throw new Error(`Invalid Jalaali year ${jy}`)
  }

  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ = leapJ + DIV(jump, 33) * 8 + DIV(MOD(jump, 33), 4)
    jp = jm
  }
  n = jy - jp

  leapJ = leapJ + DIV(n, 33) * 8 + DIV(MOD(n, 33) + 3, 4)
  if (MOD(jump, 33) === 4 && jump - n === 4) leapJ += 1

  const leapG = DIV(gy, 4) - DIV((DIV(gy, 100) + 1) * 3, 4) - 150
  const march = 20 + leapJ - leapG

  if (jump - n < 6) n = n - jump + DIV(jump + 4, 33) * 33
  leap = MOD(MOD(n + 1, 33) - 1, 4)
  if (leap === -1) leap = 4

  return { leap, gy, march }
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    DIV((gy + DIV(gm - 8, 6) + 100100) * 1461, 4) +
    DIV(153 * MOD(gm + 9, 12) + 2, 5) +
    gd -
    34840408
  d = d - DIV(DIV(gy + 100100 + DIV(gm - 8, 6), 100) * 3, 4) + 752
  return d
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631
  j = j + DIV(DIV(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = DIV(MOD(j, 1461), 4) * 5 + 308
  const gd = DIV(MOD(i, 153), 5) + 1
  const gm = MOD(DIV(i, 153), 12) + 1
  const gy = DIV(j, 1461) - 100100 + DIV(8 - gm, 6)
  return { gy, gm, gd }
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy)
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - DIV(jm, 7) * (jm - 7) + jd - 1
}

function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy
  let jy = gy - 621
  const r = jalCal(jy)
  const jdn1f = g2d(gy, 3, r.march)
  let k = jdn - jdn1f
  let jm = 0
  let jd = 0

  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + DIV(k, 31)
      jd = MOD(k, 31) + 1
      return { jy, jm, jd }
    }
    k -= 186
  } else {
    jy -= 1
    k += 179
    if (r.leap === 1) k += 1
  }
  jm = 7 + DIV(k, 30)
  jd = MOD(k, 30) + 1
  return { jy, jm, jd }
}

const pad2 = (value: number) => String(value).padStart(2, '0')

const normalizeDigits = (input: string): string =>
  input
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const todayISO = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

export const isoToJalali = (isoDate: string): { jy: number; jm: number; jd: number } | null => {
  const datePart = isoDate?.slice(0, 10)
  if (!datePart || !ISO_DATE_RE.test(datePart)) return null
  const [gy, gm, gd] = datePart.split('-').map(Number)
  const date = new Date(Date.UTC(gy, gm - 1, gd))
  if (
    date.getUTCFullYear() !== gy ||
    date.getUTCMonth() !== gm - 1 ||
    date.getUTCDate() !== gd
  ) {
    return null
  }
  try {
    return d2j(g2d(gy, gm, gd))
  } catch {
    return null
  }
}

export const jalaliToISO = (jy: number, jm: number, jd: number): string | null => {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return null
  if (jy < 1200 || jy > 1600 || jm < 1 || jm > 12) return null
  const maxDay = jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29
  if (jd < 1 || jd > maxDay) return null
  try {
    const g = d2g(j2d(jy, jm, jd))
    return `${g.gy}-${pad2(g.gm)}-${pad2(g.gd)}`
  } catch {
    return null
  }
}

/** Format an ISO/Gregorian date (YYYY-MM-DD or full timestamp) as Jalali `YYYY/MM/DD`. */
export const formatJalali = (isoDate: string | null | undefined): string => {
  if (!isoDate) return '—'
  const datePart = isoDate.includes('T')
    ? (() => {
        const date = new Date(isoDate)
        if (Number.isNaN(date.getTime())) return ''
        return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
      })()
    : isoDate.slice(0, 10)
  const j = isoToJalali(datePart)
  if (!j) return '—'
  return `${j.jy}/${pad2(j.jm)}/${pad2(j.jd)}`
}

/** Parse user-entered Jalali date (e.g. 1405/09/28, accepts Persian digits) to ISO date. */
export const parseJalaliInput = (input: string): string | null => {
  const normalized = normalizeDigits(input).trim()
  if (!normalized) return null
  const parts = normalized.split(/[/\-.\s]+/).filter(Boolean)
  if (parts.length !== 3) return null
  const [jy, jm, jd] = parts.map((part) => Number(part))
  if (!Number.isFinite(jy) || !Number.isFinite(jm) || !Number.isFinite(jd)) return null
  if (parts[0].length < 4) return null
  return jalaliToISO(jy, jm, jd)
}

export const isoToJalaliInput = (isoDate: string): string => {
  const j = isoToJalali(isoDate)
  if (!j) return ''
  return `${j.jy}/${pad2(j.jm)}/${pad2(j.jd)}`
}
