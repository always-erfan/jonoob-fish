import { describe, expect, it } from 'vitest'
import { formatJalali, isoToJalali, jalaliToISO, parseJalaliInput, todayISO } from './jalali'

describe('Jalali date helpers', () => {
  it('converts Gregorian dates to Jalali and back', () => {
    expect(isoToJalali('2026-03-21')).toEqual({ jy: 1405, jm: 1, jd: 1 })
    expect(isoToJalali('2026-12-19')).toEqual({ jy: 1405, jm: 9, jd: 28 })
    expect(jalaliToISO(1405, 9, 28)).toBe('2026-12-19')
    expect(jalaliToISO(1403, 12, 30)).toBe('2025-03-20')
  })

  it('formats dates and parses Jalali input including Persian digits', () => {
    expect(formatJalali('2026-12-19')).toBe('1405/09/28')
    expect(formatJalali(null)).toBe('—')
    expect(parseJalaliInput('1405/09/28')).toBe('2026-12-19')
    expect(parseJalaliInput('۱۴۰۵/۰۹/۲۸')).toBe('2026-12-19')
    expect(parseJalaliInput('1405/13/01')).toBeNull()
    expect(parseJalaliInput('not-a-date')).toBeNull()
  })

  it('todayISO returns a valid date-only value', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
