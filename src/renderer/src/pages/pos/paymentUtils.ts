import { createEmptyCheckDetails, validateCheckDetails, type CheckDetailsValue } from '@/components/common/CheckFields'
import { formatPrice } from '@/libs/format'
import type { CartItem } from '@/stores/cartStore'
import { invoiceService } from '@/services/invoice.service'
import type { CreatePaymentInput, Customer, PaymentMethod } from 'src/shared/types'

export interface PaymentRow {
    id: string
    method: PaymentMethod
    amount: number
    bank_card_id: number | null
    trace_number: string
    check: CheckDetailsValue
}

export const createPaymentRow = (id: string, amount = 0): PaymentRow => ({
    id,
    method: 'cash',
    amount,
    bank_card_id: null,
    trace_number: '',
    check: createEmptyCheckDetails(),
})

interface PaymentValidationInput {
    payments: PaymentRow[]
    totalAmount: number
    customer: Customer | null
    tipAmount: number
    tipEmployee: string
    tipMethod: 'cash' | 'card'
    tipBankCardId: number | null
}

export interface PaymentValidationResult {
    error: string | null
    totalPaid: number
    creditAmount: number
    checkPayments: PaymentRow[]
    normalizedTipAmount: number
}

export const validatePaymentAttempt = ({
    payments,
    totalAmount,
    customer,
    tipAmount,
    tipEmployee,
    tipMethod,
    tipBankCardId,
}: PaymentValidationInput): PaymentValidationResult => {
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
    const creditAmount = payments
        .filter((p) => p.method === 'credit')
        .reduce((sum, p) => sum + p.amount, 0)
    const checkPayments = payments.filter((p) => p.method === 'check')
    const normalizedTipAmount = Number.isFinite(tipAmount) ? Math.max(0, tipAmount) : 0

    const validate = (): string | null => {
        if (totalPaid !== totalAmount) {
            return `مبلغ پرداختی (${formatPrice(totalPaid)}) با مبلغ کل (${formatPrice(totalAmount)}) مطابقت ندارد`
        }
        if (creditAmount > 0 && !customer) {
            return 'برای ثبت نسیه باید یک مشتری انتخاب کنید'
        }
        if (checkPayments.length > 0 && !customer) {
            return 'برای ثبت فروش چکی باید یک مشتری انتخاب کنید'
        }
        for (const payment of checkPayments) {
            const checkError = validateCheckDetails(payment.check)
            if (checkError) return checkError
        }
        if (normalizedTipAmount > 0) {
            if (!tipEmployee.trim()) {
                return 'نام کارمند برای انعام را وارد کنید'
            }
            if (tipMethod === 'card' && !tipBankCardId) {
                return 'برای انعام کارتی، کارت بانکی را انتخاب کنید'
            }
        }
        return null
    }

    return {
        error: validate(),
        totalPaid,
        creditAmount,
        checkPayments,
        normalizedTipAmount,
    }
}

export const addCartItemsToInvoice = async (
    invoiceId: number,
    items: CartItem[]
): Promise<boolean> => {
    for (const item of items) {
        const success = await invoiceService.addItem({
            invoice_id: invoiceId,
            product_id: item.id!,
            product_name: item.name,
            quantity: item.cartQuantity,
            unit_price: item.sale_price,
            discount: item.discount,
            total: item.cartTotal,
        })

        if (!success) return false
    }
    return true
}

export const buildPaymentInputs = (
    payments: PaymentRow[],
    invoiceId: number,
    customer: Customer | null
): CreatePaymentInput[] =>
    payments.map((p) => ({
        invoice_id: invoiceId,
        amount: p.amount,
        method: p.method,
        bank_card_id: p.bank_card_id,
        trace_number: p.trace_number || null,
        is_credit: p.method === 'credit' ? 1 : 0,
        customer_id: customer?.id ?? null,
        payment_purpose: 'new_invoice',
        check:
            p.method === 'check'
                ? {
                      check_number: p.check.check_number.trim(),
                      bank_name: p.check.bank_name.trim() || null,
                      registered_date: p.check.registered_date,
                      due_date: p.check.due_date,
                      notes: p.check.notes.trim() || null,
                  }
                : undefined,
    }))
