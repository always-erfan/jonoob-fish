export type InvoiceStatus = 'draft' | 'completed' | 'voided'
export type SaleType = 'normal' | 'miscellaneous' | 'non_printed'

export interface Invoice {
  id?: number
  invoice_number: string
  shift_id: number
  user_id: number
  customer_id?: number | null
  subtotal: number
  discount: number
  total: number
  paid_credit: number
  remaining_credit: number
  sale_type: SaleType
  status: InvoiceStatus
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export type CreateInvoiceInput = {
  shift_id: number
  user_id: number
  customer_id?: number
  sale_type?: SaleType
  notes?: string
}

export type CompleteInvoiceInput = {
  subtotal: number
  discount: number
  total: number
}