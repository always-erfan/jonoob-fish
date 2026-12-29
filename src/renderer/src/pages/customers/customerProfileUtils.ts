export const transactionTypeLabels: Record<string, { label: string; color: string }> = {
    credit_created: { label: 'ایجاد بدهی', color: 'text-destructive' },
    payment_received: { label: 'پرداخت دریافتی', color: 'text-green-600' },
    manual_adjustment: { label: 'تنظیم دستی', color: 'text-blue-600' }
}

export const getTransactionType = (type: string) =>
    transactionTypeLabels[type] || { label: type, color: '' }
