import type { CheckPaymentInput } from './check.types'

export type CustomerTransactionType = 'credit_created' | 'payment_received' | 'manual_adjustment'

export interface CustomerTransaction {
    id?: number
    customer_id: number
    type: CustomerTransactionType
    amount: number
    reference_invoice_id?: number | null
    reference_payment_id?: number | null
    description?: string | null
    created_at?: string
}

export interface InvoiceCreditPayment {
    id?: number
    invoice_id: number
    payment_id: number
    amount: number
    created_at?: string
}

export interface CreditInvoiceInfo {
    invoice_id: number
    invoice_number: string
    total: number
    paid: number
    remaining: number
    created_at: string
}


export interface CustomerLedgerEntry {
    id: number
    type: CustomerTransactionType
    amount: number
    description: string | null
    invoice_number?: string | null
    created_at: string
    balance_after: number
}


export type SettlementPaymentMethod = 'cash' | 'card' | 'transfer' | 'check'

export interface CreditSettlementInput {
    customer_id: number
    amount: number
    shift_id: number
    user_id: number
    method: SettlementPaymentMethod
    bank_card_id?: number
    check?: CheckPaymentInput
    target_invoice_ids?: number[]
}