import type { InvoiceItem } from './invoice-item.types'
import type { Payment } from './payment.types'
import type { Check, CheckPaymentInput } from './check.types'

export type InvoiceStatus = 'draft' | 'completed' | 'voided'
export type SaleType = 'normal' | 'miscellaneous' | 'non_printed'

export type InvoiceSortField =
  | 'created_at'
  | 'invoice_number'
  | 'total'
  | 'customer_name'
  | 'status'

export type InvoiceSortOrder = 'asc' | 'desc'

export interface InvoiceListParams {
  page?: number
  pageSize?: number
  search?: string
  startDate?: string
  endDate?: string
  status?: InvoiceStatus | 'all'
  saleType?: SaleType | 'all'
  sortBy?: InvoiceSortField
  sortOrder?: InvoiceSortOrder
}

export interface InvoiceListItem extends Invoice {
  customer_name?: string | null
  customer_phone?: string | null
  item_count?: number
}

export interface InvoiceListResult {
  items: InvoiceListItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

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
export interface InvoiceDetailPayment extends Payment {
  bank_card_name?: string | null
  check?: Check | null
}

export interface InvoiceDetail {
  invoice: Invoice
  customer_name: string | null
  customer_phone: string | null
  user_name: string | null
  items: InvoiceItem[]
  payments: InvoiceDetailPayment[]
}

export interface UpdateInvoiceItemInput {
  id?: number
  product_id: number
  quantity: number
  unit_price: number
  discount: number
}

export interface UpdateInvoicePaymentInput {
  id?: number
  amount: number
  method: Payment['method']
  bank_card_id?: number | null
  trace_number?: string | null
  card_number_masked?: string | null
  is_credit?: number
  notes?: string | null
  check?: CheckPaymentInput
}

export interface UpdateInvoiceInput {
  invoice_id: number
  customer_id?: number | null
  notes?: string | null
  sale_type?: SaleType
  items: UpdateInvoiceItemInput[]
  payments?: UpdateInvoicePaymentInput[]
}
