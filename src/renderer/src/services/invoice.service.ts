import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    CompleteInvoiceInput,
    CreateInvoiceInput,
    CreateInvoiceItemInput,
    CreatePaymentInput,
    InvoiceItem,
    Payment
} from 'src/shared/types'

interface CompleteInvoiceData {
    invoice_id: number
    totals: CompleteInvoiceInput
    payments: CreatePaymentInput[]
    customer_credit_amount?: number
}
interface VoidInvoiceData {
    invoice_id: number
    reason?: string
}
export const invoiceService = {
    async create(data: CreateInvoiceInput): Promise<{ id: number; invoice_number: string } | null> {
        try {
            const result = await window.api.invoices.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ایجاد فاکتور')
                return null
            }
            return result.data!
        } catch (error) {
            logger.error('Failed to create invoice', error)
            toast.error('خطای غیرمنتظره در ایجاد فاکتور')
            return null
        }
    },

    async addItem(data: CreateInvoiceItemInput): Promise<boolean> {
        try {
            const result = await window.api.invoices.addItem(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در افزودن به فاکتور')
                return false
            }
            return true
        } catch (error) {
            logger.error('Failed to add invoice item', error)
            return false
        }
    },

    async removeItem(itemId: number): Promise<boolean> {
        try {
            const result = await window.api.invoices.removeItem(itemId)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف آیتم')
                return false
            }
            return true
        } catch (error) {
            logger.error('Failed to remove invoice item', error)
            return false
        }
    },

    async getItems(invoiceId: number): Promise<InvoiceItem[]> {
        try {
            const result = await window.api.invoices.getItems(invoiceId)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch invoice items', error)
            return []
        }
    },

    async complete(data: CompleteInvoiceData, options?: { silent?: boolean }): Promise<boolean> {
        try {
            const result = await window.api.invoices.complete(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در نهایی‌سازی فاکتور')
                return false
            }
            if (!options?.silent) {
                toast.success('فاکتور با موفقیت ثبت شد')
            }
            return true
        } catch (error) {
            logger.error('Failed to complete invoice', error)
            toast.error('خطای غیرمنتظره در ثبت فاکتور')
            return false
        }
    },

    async void(data: VoidInvoiceData): Promise<boolean> {
        try {
            const result = await window.api.invoices.void(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ابطال فاکتور')
                return false
            }
            toast.success('فاکتور با موفقیت ابطال شد')
            return true
        } catch (error) {
            logger.error('Failed to void invoice', error)
            return false
        }
    },
    async getShiftTotals(shiftId: number): Promise<{
        total_invoices: number
        total_subtotal: number
        total_discount: number
        total_sales: number
    } | null> {
        try {
            const result = await window.api.invoices.getShiftTotals(shiftId)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error('Failed to get shift totals', error)
            return null
        }
    },
    async getByCustomer(customerId: number): Promise<Payment[]> {
        try {
            const result = await window.api.payments.getByCustomer(customerId)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error(`Failed to fetch payments for customer: ${customerId}`, error)
            return []
        }
    },
}