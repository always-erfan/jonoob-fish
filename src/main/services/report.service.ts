import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { ShiftReport, GenerateShiftReportInput } from '../../shared/types'

export class ReportService {
  generateShiftReport(input: GenerateShiftReportInput): ServiceResult<ShiftReport> {
    try {
      const shift = models.shift!.findById(input.shift_id)
      if (!shift) {
        return { success: false, error: 'Shift not found' }
      }

      const user = models.user!.findById(shift.user_id)
      const userName = user?.full_name ?? 'Unknown'

      // Get completed invoices for this shift
      const completedInvoices = models.invoice!.findCompletedByShift(input.shift_id)
      const voidedInvoices = models.invoice!.findVoidedByShift(input.shift_id)

      // Calculate sales summary
      let totalSubtotal = 0
      let totalDiscount = 0
      let totalNetSales = 0

      for (const invoice of completedInvoices) {
        totalSubtotal += invoice.subtotal
        totalDiscount += invoice.discount
        totalNetSales += invoice.total
      }

      // Get all payments for completed invoices
      const allPayments = []
      for (const invoice of completedInvoices) {
        const payments = models.payment!.findByInvoice(invoice.id!)
        allPayments.push(...payments)
      }

      // Calculate payment summary by method
      const cashPayments = allPayments.filter(p => p.method === 'cash')
      const cardPayments = allPayments.filter(p => p.method === 'card')
      const creditPayments = allPayments.filter(p => p.method === 'credit' || p.is_credit === 1)
      const transferPayments = allPayments.filter(p => p.method === 'transfer')
      const mixedPayments = allPayments.filter(p => p.method === 'mixed')

      const cashTotal = cashPayments.reduce((sum, p) => sum + p.amount, 0)
      const cardTotal = cardPayments.reduce((sum, p) => sum + p.amount, 0)
      const creditTotal = creditPayments.reduce((sum, p) => sum + p.amount, 0)
      const transferTotal = transferPayments.reduce((sum, p) => sum + p.amount, 0)
      const mixedTotal = mixedPayments.reduce((sum, p) => sum + p.amount, 0)

      const totalReceived = cashTotal + cardTotal + transferTotal + mixedTotal

      // Calculate bank card summary
      const bankCardSummary = []
      const bankCards = models.bankCard!.findAllActive()

      for (const card of bankCards) {
        const cardPayments = allPayments.filter(p => p.bank_card_id === card.id)
        if (cardPayments.length > 0) {
          const cardTotal = cardPayments.reduce((sum, p) => sum + p.amount, 0)
          bankCardSummary.push({
            bank_card_id: card.id!,
            bank_name: card.bank_name,
            card_number: card.card_number,
            total: cardTotal,
            count: cardPayments.length
          })
        }
      }

      // Calculate credit summary
      const creditSales = allPayments.filter(p => p.is_credit === 1)
      const totalCreditSales = creditSales.reduce((sum, p) => sum + p.amount, 0)

      // Get expenses for this shift
      const expenses = models.expense!.findByShift(input.shift_id)
      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

      // Group expenses by category
      const expenseByCategory = new Map<string, { total: number; count: number }>()
      for (const expense of expenses) {
        const category = expense.category ?? 'other'
        const existing = expenseByCategory.get(category) ?? { total: 0, count: 0 }
        existing.total += expense.amount
        existing.count += 1
        expenseByCategory.set(category, existing)
      }

      const expenseByCategoryArray = Array.from(expenseByCategory.entries()).map(
        ([category, data]) => ({
          category,
          total: data.total,
          count: data.count
        })
      )

      // Calculate cash reconciliation
      const cashReceived = cashTotal
      const cashExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
      const expectedCash = shift.opening_cash + cashReceived - cashExpenses
      const actualCash = input.actual_cash ?? null
      const difference = actualCash !== null ? actualCash - expectedCash : null

      // Calculate void summary
      const voidTotal = voidedInvoices.reduce((sum, i) => sum + i.total, 0)

      const report: ShiftReport = {
        shift_id: shift.id!,
        user_id: shift.user_id,
        user_name: userName,
        shift_type: shift.type,
        start_time: shift.start_time,
        end_time: shift.end_time ?? null,
        status: shift.status,

        sales_summary: {
          total_invoices: completedInvoices.length,
          total_voided: voidedInvoices.length,
          subtotal: totalSubtotal,
          discount: totalDiscount,
          net_sales: totalNetSales
        },

        payment_summary: {
          cash: {
            method: 'cash',
            total: cashTotal,
            count: cashPayments.length
          },
          card: {
            method: 'card',
            total: cardTotal,
            count: cardPayments.length
          },
          credit: {
            method: 'credit',
            total: creditTotal,
            count: creditPayments.length
          },
          transfer: {
            method: 'transfer',
            total: transferTotal,
            count: transferPayments.length
          },
          mixed: {
            method: 'mixed',
            total: mixedTotal,
            count: mixedPayments.length
          },
          total_received: totalReceived
        },

        bank_card_summary: bankCardSummary,

        credit_summary: {
          total_credit_sales: totalCreditSales,
          total_credit_settled: 0,
          outstanding_credit: totalCreditSales
        },

        expense_summary: {
          total: totalExpenses,
          count: expenses.length,
          by_category: expenseByCategoryArray
        },

        cash_reconciliation: {
          opening_cash: shift.opening_cash,
          cash_received: cashReceived,
          cash_expenses: cashExpenses,
          expected_cash: expectedCash,
          actual_cash: actualCash,
          difference: difference
        },

        void_summary: {
          total: voidTotal,
          count: voidedInvoices.length
        },

        notes: input.notes ?? null
      }

      return { success: true, data: report }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getDailySummary(date: string): ServiceResult<{
    total_sales: number
    total_invoices: number
    total_cash: number
    total_card: number
    total_credit: number
    total_expenses: number
  }> {
    try {
      const shifts = models.shift!.findByDate(date)

      let totalSales = 0
      let totalInvoices = 0
      let totalCash = 0
      let totalCard = 0
      let totalCredit = 0
      let totalExpenses = 0

      for (const shift of shifts) {
        const invoices = models.invoice!.findCompletedByShift(shift.id!)
        totalInvoices += invoices.length

        for (const invoice of invoices) {
          totalSales += invoice.total
          const payments = models.payment!.findByInvoice(invoice.id!)
          for (const payment of payments) {
            if (payment.method === 'cash') totalCash += payment.amount
            else if (payment.method === 'card') totalCard += payment.amount
            else if (payment.method === 'credit' || payment.is_credit === 1) totalCredit += payment.amount
          }
        }

        const expenses = models.expense!.findByShift(shift.id!)
        totalExpenses += expenses.reduce((sum, e) => sum + e.amount, 0)
      }

      return {
        success: true,
        data: {
          total_sales: totalSales,
          total_invoices: totalInvoices,
          total_cash: totalCash,
          total_card: totalCard,
          total_credit: totalCredit,
          total_expenses: totalExpenses
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getSalesByDateRange(startDate: string, endDate: string): ServiceResult<Array<{
    date: string
    total_sales: number
    total_invoices: number
  }>> {
    try {
      const results = []
      const currentDate = new Date(startDate)
      const end = new Date(endDate)

      while (currentDate <= end) {
        const dateStr = currentDate.toISOString().split('T')[0]
        const shifts = models.shift!.findByDate(dateStr)

        let dailySales = 0
        let dailyInvoices = 0

        for (const shift of shifts) {
          const invoices = models.invoice!.findCompletedByShift(shift.id!)
          dailyInvoices += invoices.length
          dailySales += invoices.reduce((sum, i) => sum + i.total, 0)
        }

        results.push({
          date: dateStr,
          total_sales: dailySales,
          total_invoices: dailyInvoices
        })

        currentDate.setDate(currentDate.getDate() + 1)
      }

      return { success: true, data: results }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getTopSellingProducts(startDate?: string, endDate?: string, limit: number = 10): ServiceResult<Array<{
    product_id: number
    product_name: string
    total_quantity: number
    total_sales: number
  }>> {
    try {
      let sql = `
        SELECT
          ii.product_id,
          ii.product_name,
          SUM(ii.quantity) as total_quantity,
          SUM(ii.total) as total_sales
        FROM invoice_items ii
        JOIN invoices i ON ii.invoice_id = i.id
        WHERE i.status = 'completed'
      `
      const params: any[] = []

      if (startDate && endDate) {
        sql += ` AND DATE(i.created_at) BETWEEN ? AND ?`
        params.push(startDate, endDate)
      }

      sql += `
        GROUP BY ii.product_id
        ORDER BY total_sales DESC
        LIMIT ?
      `
      params.push(limit)

      const data = models.invoiceItem!['_rawQuery'](sql, params)

      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const reportService = new ReportService()