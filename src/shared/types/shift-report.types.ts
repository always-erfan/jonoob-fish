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
    total_received: number
  }

  bank_card_summary: ShiftReportBankCardSummary[]

  credit_summary: {
    total_credit_sales: number
    total_credit_settled: number
    outstanding_credit: number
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

  notes: string | null
}

export interface GenerateShiftReportInput {
  shift_id: number
  actual_cash?: number
  notes?: string
}
