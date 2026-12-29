import { formatPrice } from '@/libs/format'
import type { Shift } from 'src/shared/types'

export const paymentMethodLabels: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت بانکی',
    credit: 'نسیه',
    transfer: 'انتقال وجه',
    mixed: 'ترکیبی',
    check: 'چک',
}

export const saleTypeLabels: Record<string, string> = {
    normal: 'عادی',
    miscellaneous: 'متفرقه',
    non_printed: 'بدون پرینت',
}

export const invoiceStatusLabels: Record<string, string> = {
    draft: 'پیش‌نویس',
    completed: 'تکمیل‌شده',
    voided: 'باطل‌شده',
}

export const expenseCategoryLabels: Record<string, string> = {
    purchase: 'خرید',
    transport: 'حمل و نقل',
    maintenance: 'تعمیرات',
    utilities: 'آب و برق',
    other: 'سایر',
}

export const activityActionLabels: Record<string, string> = {
    COMPLETE_INVOICE: 'ثبت فاکتور',
    VOID_INVOICE: 'ابطال فاکتور',
    DELETE_INVOICE: 'حذف فاکتور',
    EDIT_INVOICE: 'ویرایش فاکتور',
    CLEAR_CHECK: 'وصول چک',
    TIP_COLLECTED: 'ثبت انعام کارکنان',
    PAY_TIP: 'پرداخت انعام کارکنان',
}

export const PAYMENT_METHODS = ['cash', 'card', 'credit', 'transfer', 'mixed', 'check'] as const

export const formatQuantity = (value: number): string =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)

/** Keeps the original "-" placeholder for missing amounts. */
export const formatPriceOrDash = (value: number | null | undefined): string =>
    value === null || value === undefined ? '-' : formatPrice(value)

export const getCashDifference = (shift: Pick<Shift, 'closing_cash' | 'expected_cash' | 'opening_cash'> | undefined): number | null => {
    if (!shift) return null
    if (
        shift.closing_cash === null ||
        shift.closing_cash === undefined ||
        shift.expected_cash === null ||
        shift.expected_cash === undefined
    ) {
        return null
    }
    return shift.closing_cash - shift.expected_cash
}
