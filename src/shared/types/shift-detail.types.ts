import type { Shift } from './shift.types'
import type { Invoice } from './invoice.types'
import type { InvoiceItem } from './invoice-item.types'
import type { Payment } from './payment.types'
import type { Expense } from './expense.types'
import type { ActivityLog } from './activity-log.types'
import type { ShiftReport } from './shift-report.types'

export interface ShiftDetailPayment extends Payment {
  bank_card_name?: string | null
}

export interface ShiftDetailInvoice extends Invoice {
  customer_name?: string | null
  items: InvoiceItem[]
  payments: ShiftDetailPayment[]
}

export interface ShiftDetailActivityLog extends ActivityLog {
  user_name?: string | null
}

export interface ShiftDetail {
  shift: Shift
  report: ShiftReport | null
  invoices: ShiftDetailInvoice[]
  expenses: Expense[]
  activity_logs: ShiftDetailActivityLog[]
}
