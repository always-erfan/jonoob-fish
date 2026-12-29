import { formatPrice } from '@/libs/format'
import type { Check, CheckStatus } from 'src/shared/types'

export type PendingAction = 'clear' | 'bounce' | 'pending' | 'delete'

export const checkStatusLabels: Record<CheckStatus, string> = {
    pending: 'در انتظار وصول',
    cleared: 'وصول‌شده',
    bounced: 'برگشتی',
}

export const checkActionTitles: Record<PendingAction, string> = {
    clear: 'ثبت وصول چک',
    bounce: 'ثبت چک برگشتی',
    pending: 'بازگردانی به در انتظار وصول',
    delete: 'حذف چک',
}

export function getCheckActionDescription(
    actionCheck: Check | null,
    pendingAction: PendingAction | null
): string {
    if (!actionCheck) return ''
    const base = `چک شماره ${actionCheck.check_number} به مبلغ ${formatPrice(actionCheck.amount)} تومان برای ${actionCheck.customer_name || 'مشتری'}`
    if (pendingAction === 'clear') {
        return `${base} به عنوان وصول‌شده ثبت شود؟ در صورت باز بودن شیفت، مبلغ آن در آورده‌های شیفت لحاظ می‌شود.`
    }
    if (pendingAction === 'bounce') {
        return `${base} به عنوان چک برگشتی ثبت شود؟`
    }
    if (pendingAction === 'pending') {
        return `${base} به حالت در انتظار وصول برگردد؟ در صورت وصول قبلی، از آورده‌های شیفت مربوط حذف می‌شود.`
    }
    return `${base} حذف شود؟ این عمل قابل بازگشت نیست.`
}
