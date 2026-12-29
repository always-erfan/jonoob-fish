import { createEmptyCheckDetails, validateCheckDetails, type CheckDetailsValue } from '@/components/common/CheckFields'
import type { InvoiceDetail, PaymentMethod, UpdateInvoiceInput } from 'src/shared/types'
import { toast } from 'sonner'

export interface EditableItem {
    key: string
    product_id: number
    quantity: string
    unit_price: string
    discount: string
}

export interface EditablePayment {
    key: string
    method: PaymentMethod
    amount: string
    bank_card_id: number | null
    trace_number: string
    card_number_masked: string | null
    is_credit: number
    notes: string | null
    check: CheckDetailsValue
    check_status?: 'pending' | 'cleared' | 'bounced' | null
}

export interface ParsedItem extends EditableItem {
    quantityNum: number
    unitPriceNum: number
    discountNum: number
    total: number
}

export function toEditableItems(data: InvoiceDetail): EditableItem[] {
    return data.items.map((item) => ({
        key: `item-${item.id}`,
        product_id: item.product_id,
        quantity: String(item.quantity),
        unit_price: String(item.unit_price),
        discount: String(item.discount ?? 0)
    }))
}

export function toEditablePayments(data: InvoiceDetail): EditablePayment[] {
    return data.payments.map((payment) => ({
        key: `payment-${payment.id}`,
        method: payment.method,
        amount: String(payment.amount),
        bank_card_id: payment.bank_card_id ?? null,
        trace_number: payment.trace_number ?? '',
        card_number_masked: payment.card_number_masked ?? null,
        is_credit: payment.is_credit ?? 0,
        notes: payment.notes ?? null,
        check: payment.check
            ? {
                  check_number: payment.check.check_number,
                  bank_name: payment.check.bank_name ?? '',
                  registered_date: payment.check.registered_date,
                  due_date: payment.check.due_date,
                  notes: payment.check.notes ?? ''
              }
            : createEmptyCheckDetails(),
        check_status: payment.check?.status ?? null
    }))
}

export const emptyPayment = (): EditablePayment => ({
    key: `new-payment-${Date.now()}`,
    method: 'cash',
    amount: '',
    bank_card_id: null,
    trace_number: '',
    card_number_masked: null,
    is_credit: 0,
    notes: null,
    check: createEmptyCheckDetails(),
    check_status: null
})

export function parseEditableItems(items: EditableItem[]): ParsedItem[] {
    return items.map((item) => {
        const quantity = Number(item.quantity)
        const unitPrice = Number(item.unit_price)
        const discount = Number(item.discount || 0)
        const baseTotal = Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0
        const total = Number.isFinite(discount) && discount >= 0 ? Math.max(0, baseTotal - discount) : baseTotal
        return { ...item, quantityNum: quantity, unitPriceNum: unitPrice, discountNum: discount, total }
    })
}

export function calculateTotals(items: ParsedItem[], payments: EditablePayment[]) {
    const editSubtotal = items.reduce(
        (sum, item) => sum + (Number.isFinite(item.quantityNum) && Number.isFinite(item.unitPriceNum) ? item.quantityNum * item.unitPriceNum : 0),
        0
    )
    const editDiscount = items.reduce((sum, item) => sum + (Number.isFinite(item.discountNum) ? item.discountNum : 0), 0)
    const editTotal = items.reduce((sum, item) => sum + item.total, 0)
    const editPaid = payments.reduce((sum, payment) => {
        const amount = Number(payment.amount)
        return sum + (Number.isFinite(amount) ? amount : 0)
    }, 0)
    return { editSubtotal, editDiscount, editTotal, editPaid, editRemaining: editTotal - editPaid }
}

export function validateInvoiceEdit(
    detail: InvoiceDetail,
    items: ParsedItem[],
    payments: EditablePayment[],
    totals: ReturnType<typeof calculateTotals>,
    customerId: string
): boolean {
    for (const item of items) {
        if (!item.product_id) { toast.error('محصول همه اقلام را انتخاب کنید'); return false }
        if (!Number.isFinite(item.quantityNum) || item.quantityNum <= 0) { toast.error('تعداد اقلام باید بیشتر از صفر باشد'); return false }
        if (!Number.isFinite(item.unitPriceNum) || item.unitPriceNum < 0) { toast.error('قیمت واحد نامعتبر است'); return false }
        if (!Number.isFinite(item.discountNum) || item.discountNum < 0) { toast.error('تخفیف نامعتبر است'); return false }
        if (item.discountNum > item.quantityNum * item.unitPriceNum + 0.001) {
            toast.error('تخفیف هر قلم نمی‌تواند بیشتر از مبلغ آن باشد'); return false
        }
    }
    if (detail.invoice.status !== 'completed') return true
    for (const payment of payments) {
        const amount = Number(payment.amount)
        if (!Number.isFinite(amount) || amount <= 0) { toast.error('مبلغ همه پرداخت‌ها باید بیشتر از صفر باشد'); return false }
    }
    if (Math.abs(totals.editPaid - totals.editTotal) > 0.01) {
        toast.error('جمع پرداخت‌ها باید با مبلغ کل فاکتور برابر باشد'); return false
    }
    const creditAmount = payments
        .filter((payment) => payment.method === 'credit' || payment.is_credit === 1)
        .reduce((sum, payment) => sum + Number(payment.amount), 0)
    if (creditAmount > 0 && customerId === 'none') { toast.error('برای ثبت نسیه باید مشتری انتخاب شود'); return false }
    const checkPayments = payments.filter((payment) => payment.method === 'check')
    if (checkPayments.length > 0 && customerId === 'none') { toast.error('برای ثبت فروش چکی باید مشتری انتخاب شود'); return false }
    for (const payment of checkPayments) {
        const checkError = validateCheckDetails(payment.check)
        if (checkError) { toast.error(checkError); return false }
    }
    return true
}

export function buildInvoicePayload(
    detail: InvoiceDetail,
    items: ParsedItem[],
    payments: EditablePayment[],
    fields: { customerId: string; saleType: UpdateInvoiceInput['sale_type']; notes: string }
): UpdateInvoiceInput {
    const payload: UpdateInvoiceInput = {
        invoice_id: detail.invoice.id!,
        customer_id: fields.customerId === 'none' ? null : Number(fields.customerId),
        notes: fields.notes.trim() ? fields.notes.trim() : null,
        sale_type: fields.saleType,
        items: items.map((item) => ({
            id: item.key.startsWith('item-') ? Number(item.key.replace('item-', '')) : undefined,
            product_id: item.product_id,
            quantity: item.quantityNum,
            unit_price: item.unitPriceNum,
            discount: item.discountNum
        }))
    }
    if (detail.invoice.status !== 'completed') return payload
    payload.payments = payments.map((payment) => ({
        id: payment.key.startsWith('payment-') ? Number(payment.key.replace('payment-', '')) : undefined,
        amount: Number(payment.amount),
        method: payment.method,
        bank_card_id: payment.bank_card_id,
        trace_number: payment.trace_number.trim() || null,
        card_number_masked: payment.card_number_masked,
        is_credit: payment.method === 'credit' ? 1 : 0,
        notes: payment.notes,
        check: payment.method === 'check'
            ? {
                  check_number: payment.check.check_number.trim(),
                  bank_name: payment.check.bank_name.trim() || null,
                  registered_date: payment.check.registered_date,
                  due_date: payment.check.due_date,
                  notes: payment.check.notes.trim() || null
              }
            : undefined
    }))
    return payload
}
