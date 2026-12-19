const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const isValidISODate = (value: string): boolean => {
  if (!ISO_DATE_RE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export interface CheckFieldsToValidate {
  check_number?: string | null
  amount?: number
  registered_date?: string | null
  due_date?: string | null
}

export const validateCheckFields = (input: CheckFieldsToValidate): string | null => {
  if (!input.check_number || !input.check_number.trim()) {
    return 'شماره چک الزامی است'
  }
  if (input.amount === undefined || !Number.isFinite(input.amount) || input.amount <= 0) {
    return 'مبلغ چک باید بیشتر از صفر باشد'
  }
  if (!input.registered_date || !isValidISODate(input.registered_date)) {
    return 'تاریخ ثبت چک معتبر نیست'
  }
  if (!input.due_date || !isValidISODate(input.due_date)) {
    return 'تاریخ سررسید چک معتبر نیست'
  }
  if (input.due_date < input.registered_date) {
    return 'تاریخ سررسید نمی‌تواند قبل از تاریخ ثبت باشد'
  }
  return null
}
