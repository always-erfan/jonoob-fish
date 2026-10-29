export interface InvoiceItem {
  id?: number
  invoice_id: number
  product_id: number
  product_name: string
  quantity: number
  unit_price: number
  discount: number
  total: number
  created_at?: string
}

export type CreateInvoiceItemInput = Omit<InvoiceItem, 'id' | 'created_at'>
