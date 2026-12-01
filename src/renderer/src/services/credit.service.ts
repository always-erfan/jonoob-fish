import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    CreditInvoiceInfo,
    CreditSettlementInput,
    CustomerLedgerEntry
} from 'src/shared/types'

export const creditService = {
    async getCreditInvoices(customerId: number): Promise<CreditInvoiceInfo[]> {
        try {
            const result = await window.api.credit.getCreditInvoices(customerId)
            if (!result.success) {
                logger.error('Failed to fetch credit invoices', result.error)
                return []
            }
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch credit invoices', error)
            return []
        }
    },

    async getCustomerLedger(customerId: number): Promise<CustomerLedgerEntry[]> {
        try {
            const result = await window.api.credit.getCustomerLedger(customerId)
            if (!result.success) {
                logger.error('Failed to fetch customer ledger', result.error)
                return []
            }
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch customer ledger', error)
            return []
        }
    },

    async getCustomerBalance(customerId: number): Promise<number> {
        try {
            const result = await window.api.credit.getCustomerBalance(customerId)
            if (!result.success) {
                logger.error('Failed to fetch customer balance', result.error)
                return 0
            }
            return result.data?.credit || 0
        } catch (error) {
            logger.error('Failed to fetch customer balance', error)
            return 0
        }
    },

    async receivePayment(input: CreditSettlementInput): Promise<boolean> {
        try {
            const result = await window.api.credit.receivePayment(input)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت پرداخت بدهی')
                return false
            }

            const data = result.data!
            toast.success(`پرداخت ${data.settled_amount.toLocaleString()} تومان با موفقیت ثبت شد`)

            if (data.settled_invoices.length > 0) {
                const invoiceDetails = data.settled_invoices
                    .map(inv => `${inv.invoice_number}: ${inv.settled_amount.toLocaleString()}`)
                    .join('، ')
                toast.info(`فاکتورهای تسویه شده: ${invoiceDetails}`)
            }

            return true
        } catch (error) {
            logger.error('Failed to receive payment', error)
            toast.error('خطای غیرمنتظره در ثبت پرداخت')
            return false
        }
    },

    async getSettlementsByShift(shiftId: number): Promise<{
        total_amount: number
        count: number
        payments: Array<{
            payment_id: number
            customer_id: number
            customer_name: string
            amount: number
            method: string
            created_at: string
        }>
    }> {
        try {
            const result = await window.api.credit.getSettlementsByShift(shiftId)
            if (!result.success) {
                logger.error('Failed to fetch shift settlements', result.error)
                return { total_amount: 0, count: 0, payments: [] }
            }
            return result.data || { total_amount: 0, count: 0, payments: [] }
        } catch (error) {
            logger.error('Failed to fetch shift settlements', error)
            return { total_amount: 0, count: 0, payments: [] }
        }
    },

    async getDebtors(): Promise<Array<{
        id: number
        name: string
        credit: number
        outstanding_invoices: number
    }>> {
        try {
            const result = await window.api.credit.getDebtors()
            if (!result.success) {
                logger.error('Failed to fetch debtors', result.error)
                return []
            }
            const data = result.data || []

            return data
                .filter(d => d.id !== undefined && d.id !== null)
                .map(d => ({
                    id: d.id!,
                    name: d.name,
                    credit: d.credit,
                    outstanding_invoices: d.outstanding_invoices
                }))
        } catch (error) {
            logger.error('Failed to fetch debtors', error)
            return []
        }
    }
}