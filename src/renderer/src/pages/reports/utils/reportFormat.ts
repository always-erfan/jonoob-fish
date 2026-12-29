export const parseNumericInput = (value: string): number | null => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
}

export const getPaymentMethodName = (method: string) => {
    const map: Record<string, string> = {
        cash: 'نقدی',
        card: 'کارت بانکی',
        credit: 'نسیه',
        transfer: 'انتقال وجه',
        mixed: 'ترکیبی',
        check: 'چک'
    }
    return map[method] || method
}
