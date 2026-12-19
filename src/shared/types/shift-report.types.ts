export interface ShiftReportPaymentSummary {
  method: string
  total: number
  count: number
}

export interface ShiftReportBankCardSummary {
  bank_card_id: number
  bank_name: string
  card_number: string
  total: number
  count: number
}

export interface ShiftReportVoidSummary {
  total: number
  count: number
}

export interface ShiftReportCashReconciliation {
  opening_cash: number
  cash_received: number
  cash_expenses: number
  expected_cash: number
  actual_cash: number | null
  difference: number | null
}

export interface ShiftReportScaleBreakdown {
  computed_scale_amount: number
  total_scale_amount: number
  is_scale_amount_overridden: boolean
  deductions: {
    card_payments: number
    transfer_payments: number
    mixed_payments: number
    check_payments: number
    voided_invoices: number
    expenses: number
    credit_sales: number
    discounts: number
  }
  total_deductions: number
  after_deductions: number
  additions: {
    miscellaneous_sales: number
    settlements: number
    non_printed_sales: number
    non_weighted_sales: number
  }
  total_additions: number
  cash_from_cashier: number
}

export interface ShiftReport {
  shift_id: number
  user_id: number
  user_name: string
  shift_type: string
  start_time: string
  end_time: string | null
  status: string

  sales_summary: {
    total_invoices: number
    total_voided: number
    subtotal: number
    discount: number
    net_sales: number
  }

  payment_summary: {
    cash: ShiftReportPaymentSummary
    card: ShiftReportPaymentSummary
    credit: ShiftReportPaymentSummary
    transfer: ShiftReportPaymentSummary
    mixed: ShiftReportPaymentSummary
    check: ShiftReportPaymentSummary
    total_received: number
  }

  bank_card_summary: ShiftReportBankCardSummary[]

  credit_summary: {
    total_credit_sales: number
    total_credit_settled: number
    outstanding_credit: number
  }

  check_summary: {
    total_check_sales: number
    total_check_settled: number
  }

  expense_summary: {
    total: number
    count: number
    by_category: Array<{
      category: string
      total: number
      count: number
    }>
  }

  cash_reconciliation: ShiftReportCashReconciliation

  void_summary: ShiftReportVoidSummary

  scale_breakdown: ShiftReportScaleBreakdown

  settlements?: {
    total_amount: number
    count: number
    payments: Array<{
      payment_id: number
      source?: 'credit' | 'check'
      check_id?: number
      check_number?: string | null
      due_date?: string | null
      customer_id: number
      customer_name: string
      amount: number
      method: string
      bank_card_id?: number | null
      created_at: string
    }>
  }
  sales_by_product: Array<{
    product_name: string
    total_quantity: number
    total_sales: number
  }>
  notes: string | null
}

export interface GenerateShiftReportInput {
  shift_id: number
  actual_cash?: number
  total_scale_amount?: number
  notes?: string
}
