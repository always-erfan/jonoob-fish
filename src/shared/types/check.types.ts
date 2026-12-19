export type CheckStatus = 'pending' | 'cleared' | 'bounced'

export type CheckSortField = 'created_at' | 'due_date' | 'amount' | 'customer_name' | 'status'
export type CheckSortOrder = 'asc' | 'desc'

export interface CheckPaymentInput {
  check_number: string
  bank_name?: string | null
  registered_date: string
  due_date: string
  notes?: string | null
}

export interface Check {
  id?: number
  customer_id: number
  customer_name?: string | null
  customer_phone?: string | null
  invoice_id?: number | null
  invoice_number?: string | null
  payment_id?: number | null
  check_number: string
  bank_name?: string | null
  amount: number
  registered_date: string
  due_date: string
  status: CheckStatus
  cleared_at?: string | null
  cleared_shift_id?: number | null
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export interface CreateCheckInput {
  customer_id: number
  invoice_id?: number | null
  payment_id?: number | null
  check_number: string
  bank_name?: string | null
  amount: number
  registered_date: string
  due_date: string
  notes?: string | null
}

export interface UpdateCheckInput {
  customer_id?: number
  check_number?: string
  bank_name?: string | null
  amount?: number
  registered_date?: string
  due_date?: string
  notes?: string | null
}

export interface CheckListParams {
  page?: number
  pageSize?: number
  search?: string
  status?: CheckStatus | 'all'
  startDate?: string
  endDate?: string
  sortBy?: CheckSortField
  sortOrder?: CheckSortOrder
}

export interface CheckListResult {
  items: Check[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface CheckSummary {
  total: number
  pending_count: number
  pending_total: number
  cleared_count: number
  cleared_total: number
  bounced_count: number
  bounced_total: number
}
