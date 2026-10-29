export type PaymentMethod = 'cash' | 'card' | 'credit' | 'transfer' | 'mixed'

export interface Payment {
  id?: number
  invoice_id: number
  customer_id?: number | null
  amount: number
  method: PaymentMethod
  bank_card_id?: number | null
  trace_number?: string | null
  card_number_masked?: string | null
  is_credit: number
  notes?: string | null
  created_at?: string
}

export type CreatePaymentInput = Omit<Payment, 'id' | 'created_at'>
