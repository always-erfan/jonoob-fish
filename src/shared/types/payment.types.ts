import type { CheckPaymentInput } from './check.types'

export type PaymentMethod = 'cash' | 'card' | 'credit' | 'transfer' | 'mixed' | 'check'
export type PaymentPurpose = 'new_invoice' | 'credit_settlement'

export interface Payment {
  id?: number
  invoice_id?: number | null
  customer_id?: number | null
  amount: number
  method: PaymentMethod
  bank_card_id?: number | null
  trace_number?: string | null
  card_number_masked?: string | null
  is_credit: number
  payment_purpose: PaymentPurpose
  notes?: string | null
  created_at?: string
}

export type CreatePaymentInput = Omit<Payment, 'id' | 'created_at'> & {
  check?: CheckPaymentInput
}