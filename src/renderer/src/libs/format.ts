const numberFormatter = new Intl.NumberFormat('fa-IR')

export const formatNumber = (value: number): string => numberFormatter.format(value)

export const formatPrice = (value: number | null | undefined): string =>
    numberFormatter.format(Math.round(Number(value ?? 0)))

export const formatQuantity = (value: number): string =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 3 }).format(value)

export const formatDateTime = (dateStr?: string | null): string => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return dateStr
    return new Intl.DateTimeFormat('fa-IR', {
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(date)
}

export const formatDate = (dateStr?: string | null): string => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return dateStr
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date)
}
