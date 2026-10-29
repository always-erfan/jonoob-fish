export type InvoiceStatus = 'draft' | 'completed' | 'voided'

export interface Invoice {
  id?: number
  invoice_number: string
  shift_id: number
  user_id: number
  customer_id?: number | null
  subtotal: number
  discount: number
  total: number
  status: InvoiceStatus
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export type CreateInvoiceInput = {
  shift_id: number
  user_id: number
  customer_id?: number
  notes?: string
}

export type CompleteInvoiceInput = {
  subtotal: number
  discount: number
  total: number
}
