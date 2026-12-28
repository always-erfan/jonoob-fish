export type TipPaymentMethod = 'cash' | 'card'
export type TipStatus = 'unpaid' | 'partial' | 'paid'

export interface Tip {
  id?: number
  shift_id: number
  invoice_id?: number | null
  invoice_number?: string | null
  employee_name: string
  amount: number
  method: TipPaymentMethod
  bank_card_id?: number | null
  bank_name?: string | null
  note?: string | null
  paid_amount: number
  remaining_amount?: number
  status?: TipStatus
  created_at?: string
  updated_at?: string
}

export interface TipPayout {
  id?: number
  tip_id: number
  shift_id: number
  employee_name: string
  amount: number
  note?: string | null
  invoice_number?: string | null
  tip_shift_id?: number
  created_at?: string
}

export interface CreateTipInput {
  shift_id?: number
  invoice_id?: number | null
  employee_name: string
  amount: number
  method: TipPaymentMethod
  bank_card_id?: number | null
  note?: string | null
  pay_immediately?: boolean
}

export interface CheckoutTipInput {
  employee_name: string
  amount: number
  method: TipPaymentMethod
  bank_card_id?: number | null
  note?: string | null
  pay_immediately?: boolean
}

export interface SettleTipInput {
  employee_name: string
  amount: number
  note?: string | null
  shift_id?: number
}

export interface TipEmployeeBalance {
  employee_name: string
  total_amount: number
  paid_amount: number
  remaining_amount: number
  unpaid_count: number
  oldest_created_at?: string | null
}

export interface TipShiftSummary {
  shift_id: number
  collected_total: number
  collected_cash: number
  collected_card: number
  paid_total: number
  paid_from_previous: number
}

export interface TipOverview {
  outstanding_total: number
  employees: TipEmployeeBalance[]
  current_shift: TipShiftSummary | null
  tips: Tip[]
  payouts: TipPayout[]
}
