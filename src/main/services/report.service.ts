import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  ShiftReport,
  GenerateShiftReportInput,
  Payment,
  ShiftReportBankCardSummary
} from '../../shared/types'
import { creditService } from './credit.service'

export class ReportService {
  generateShiftReport(input: GenerateShiftReportInput): ServiceResult<ShiftReport> {
    try {
      const shift = models.shift!.findById(input.shift_id)
      if (!shift) {
        return { success: false, error: 'Shift not found' }
      }

      const user = models.user!.findById(shift.user_id)
      const userName = user?.full_name ?? 'Unknown'

      const completedInvoices = models.invoice!.findCompletedByShift(input.shift_id)
      const voidedInvoices = models.invoice!.findVoidedByShift(input.shift_id)

      let totalSubtotal = 0
      let totalDiscount = 0
      let totalNetSales = 0

      for (const invoice of completedInvoices) {
        totalSubtotal += invoice.subtotal
        totalDiscount += invoice.discount
        totalNetSales += invoice.total
      }

      const allPayments: Payment[] = []
      const paymentsByInvoice = new Map<number, Payment[]>()
      for (const invoice of completedInvoices) {
        const payments = models.payment!.findByInvoice(invoice.id!)
        paymentsByInvoice.set(invoice.id!, payments)
        allPayments.push(...payments)
      }

      const isCreditPayment = (payment: Payment): boolean =>
        payment.method === 'credit' || payment.is_credit === 1

      const creditPayments = allPayments.filter(isCreditPayment)
      const checkPayments = allPayments.filter((payment) => payment.method === 'check')
      const nonCreditPayments = allPayments.filter(
        (payment) => !isCreditPayment(payment) && payment.method !== 'check'
      )
      const cashPayments = nonCreditPayments.filter((p) => p.method === 'cash')
      const cardPayments = nonCreditPayments.filter((p) => p.method === 'card')
      const transferPayments = nonCreditPayments.filter((p) => p.method === 'transfer')
      const mixedPayments = nonCreditPayments.filter((p) => p.method === 'mixed')

      const cashTotal = cashPayments.reduce((sum, p) => sum + p.amount, 0)
      const cardTotal = cardPayments.reduce((sum, p) => sum + p.amount, 0)
      const creditTotal = creditPayments.reduce((sum, p) => sum + p.amount, 0)
      const transferTotal = transferPayments.reduce((sum, p) => sum + p.amount, 0)
      const mixedTotal = mixedPayments.reduce((sum, p) => sum + p.amount, 0)
      const checkTotal = checkPayments.reduce((sum, p) => sum + p.amount, 0)

      const totalReceived = cashTotal + cardTotal + transferTotal + mixedTotal + checkTotal

      // Get settlements: credit payments received during this shift plus cleared checks
      const settlementsResult = creditService.getSettlementsByShift(input.shift_id)
      const settlements = settlementsResult.success ? settlementsResult.data : null
      const creditSettlementPayments = settlements?.payments ?? []
      const clearedChecks = models.check!.findClearedByShift(input.shift_id)
      const clearedCheckTotal = clearedChecks.reduce((sum, check) => sum + check.amount, 0)

      const checkSettlementPayments = clearedChecks.map((check) => ({
        payment_id: check.id!,
        source: 'check' as const,
        check_id: check.id!,
        check_number: check.check_number,
        due_date: check.due_date,
        customer_id: check.customer_id,
        customer_name: check.customer_name ?? 'Unknown',
        amount: check.amount,
        method: 'check',
        bank_card_id: null,
        created_at: check.cleared_at ?? check.created_at ?? new Date().toISOString()
      }))
      const settlementPayments = [
        ...creditSettlementPayments.map((payment) => ({
          ...payment,
          source: 'credit' as const
        })),
        ...checkSettlementPayments
      ]
      const totalSettlements = settlementPayments.reduce((sum, payment) => sum + payment.amount, 0)
      const totalCreditSettlements = creditSettlementPayments.reduce(
        (sum, payment) => sum + payment.amount,
        0
      )

      let settlementCashTotal = 0
      let settlementCardTotal = 0
      let settlementTransferTotal = 0
      let settlementOtherTotal = 0
      for (const settlement of creditSettlementPayments) {
        if (settlement.method === 'cash') settlementCashTotal += settlement.amount
        else if (settlement.method === 'card') settlementCardTotal += settlement.amount
        else if (settlement.method === 'transfer') settlementTransferTotal += settlement.amount
        else settlementOtherTotal += settlement.amount
      }

      const shiftTips = models.tip!.findByShift(input.shift_id)
      const shiftTipPayouts = models.tip!.findPayoutsByShift(input.shift_id)
      const tipCollectedTotal = shiftTips.reduce((sum, tip) => sum + tip.amount, 0)
      const tipCollectedCash = shiftTips
        .filter((tip) => tip.method === 'cash')
        .reduce((sum, tip) => sum + tip.amount, 0)
      const tipCollectedCard = shiftTips
        .filter((tip) => tip.method === 'card')
        .reduce((sum, tip) => sum + tip.amount, 0)
      const tipPaidFromPrevious = shiftTipPayouts
        .filter((payout) => payout.tip_shift_id !== input.shift_id)
        .reduce((sum, payout) => sum + payout.amount, 0)
      const tipPaidFromCurrent = shiftTipPayouts
        .filter((payout) => payout.tip_shift_id === input.shift_id)
        .reduce((sum, payout) => sum + payout.amount, 0)
      const tipPaidTotal = tipPaidFromCurrent + tipPaidFromPrevious

      const bankCardTransactions = [
        ...cardPayments,
        ...settlementPayments.filter((payment) => payment.method === 'card'),
        ...shiftTips
          .filter((tip) => tip.method === 'card')
          .map((tip) => ({
            amount: tip.amount,
            bank_card_id: tip.bank_card_id ?? null
          }))
      ]

      const bankCardSummary: ShiftReportBankCardSummary[] = []
      const bankCards = models.bankCard!.findAll()

      for (const card of bankCards) {
        const paymentsForCard = bankCardTransactions.filter(
          (payment) => payment.bank_card_id === card.id
        )
        if (paymentsForCard.length > 0) {
          const total = paymentsForCard.reduce((sum, p) => sum + p.amount, 0)
          bankCardSummary.push({
            bank_card_id: card.id!,
            bank_name: card.bank_name,
            card_number: card.card_number,
            total,
            count: paymentsForCard.length
          })
        }
      }

      const totalCreditSales = creditTotal

      const expenses = models.expense!.findByShift(input.shift_id)
      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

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

      // Calculate miscellaneous and non-printed sales
      const miscSales = models.invoice!.getMiscellaneousSalesByShift(input.shift_id)
      const nonPrintedSales = models.invoice!.getNonPrintedSalesByShift(input.shift_id)

      const voidTotal = voidedInvoices.reduce((sum, i) => sum + i.total, 0)

      const completedBreakdown = models.invoiceItem!.getNormalSalesBreakdownByShift(
        input.shift_id,
        'completed'
      )
      const voidedBreakdown = models.invoiceItem!.getNormalSalesBreakdownByShift(
        input.shift_id,
        'voided'
      )

      // Scale receipts only contain weighted products (kg/gram). Voided invoices are
      // included in the printed scale total and then deducted as returns below.
      const computedScaleAmount =
        completedBreakdown.weighted_gross + voidedBreakdown.weighted_gross
      const hasScaleOverride =
        typeof input.total_scale_amount === 'number' &&
        Number.isFinite(input.total_scale_amount) &&
        input.total_scale_amount >= 0
      const totalScaleAmount = hasScaleOverride
        ? (input.total_scale_amount as number)
        : computedScaleAmount
      const isScaleAmountOverridden =
        hasScaleOverride && totalScaleAmount !== computedScaleAmount

      const weightedDiscounts =
        completedBreakdown.weighted_discount + voidedBreakdown.weighted_discount
      const voidedWeightedReturns = voidedBreakdown.weighted_net
      const nonWeightedSales = completedBreakdown.non_weighted_net

      const cardDeductions = cardTotal + settlementCardTotal + tipCollectedCard
      const transferDeductions = transferTotal + settlementTransferTotal
      const mixedDeductions = mixedTotal + settlementOtherTotal
      const checkDeductions = checkTotal + clearedCheckTotal

      const deductions =
        cardDeductions +
        transferDeductions +
        mixedDeductions +
        checkDeductions +
        voidedWeightedReturns +
        totalExpenses +
        creditTotal +
        weightedDiscounts +
        tipPaidTotal
      const afterDeductions = totalScaleAmount - deductions

      const additions =
        miscSales + totalSettlements + nonPrintedSales + nonWeightedSales + tipCollectedTotal
      const cashFromCashier = afterDeductions + additions

      const actualCash = input.actual_cash ?? shift.closing_cash ?? null
      const expectedCash = shift.opening_cash + cashFromCashier
      const difference = actualCash !== null ? actualCash - expectedCash : null
      const outstandingCredit = completedInvoices.reduce(
        (sum, invoice) => sum + Math.max(0, invoice.remaining_credit ?? 0),
        0
      )
      const salesByProductResult = this.getShiftSalesByProduct(input.shift_id)
      const salesByProduct = salesByProductResult.success ? salesByProductResult.data : []
      const nonWeightedSalesItems = models.invoiceItem!.getNonWeightedSalesItemsByShift(
        input.shift_id
      )

      const creditSalesItems = completedInvoices.flatMap((invoice) => {
        const invoicePayments = paymentsByInvoice.get(invoice.id!) ?? []
        const creditAmount = invoicePayments
          .filter(isCreditPayment)
          .reduce((sum, payment) => sum + payment.amount, 0)
        if (creditAmount <= 0) return []
        const customer = invoice.customer_id
          ? models.customer!.findById(invoice.customer_id)
          : undefined
        return [
          {
            invoice_id: invoice.id!,
            invoice_number: invoice.invoice_number,
            customer_name: customer?.name ?? 'مشتری متفرقه',
            sale_type: invoice.sale_type ?? 'normal',
            credit_amount: creditAmount,
            remaining_credit: invoice.remaining_credit ?? 0,
            total: invoice.total,
            created_at: invoice.created_at ?? new Date().toISOString()
          }
        ]
      })

      const expenseItems = expenses.map((expense) => ({
        id: expense.id!,
        description: expense.description,
        category: expense.category ?? null,
        amount: expense.amount,
        created_at: expense.created_at ?? new Date().toISOString()
      }))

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
        // @ts-expect-error
        sales_by_product: salesByProduct,
        non_weighted_sales_items: nonWeightedSalesItems,
        payment_summary: {
          cash: { method: 'cash', total: cashTotal, count: cashPayments.length },
          card: { method: 'card', total: cardTotal, count: cardPayments.length },
          credit: { method: 'credit', total: creditTotal, count: creditPayments.length },
          transfer: { method: 'transfer', total: transferTotal, count: transferPayments.length },
          mixed: { method: 'mixed', total: mixedTotal, count: mixedPayments.length },
          check: { method: 'check', total: checkTotal, count: checkPayments.length },
          total_received: totalReceived
        },
        bank_card_summary: bankCardSummary,
        credit_summary: {
          total_credit_sales: totalCreditSales,
          total_credit_settled: totalCreditSettlements,
          outstanding_credit: outstandingCredit
        },
        check_summary: {
          total_check_sales: checkTotal,
          total_check_settled: clearedCheckTotal
        },
        expense_summary: {
          total: totalExpenses,
          count: expenses.length,
          by_category: expenseByCategoryArray
        },
        cash_reconciliation: {
          opening_cash: shift.opening_cash,
          cash_received: cashTotal + settlementCashTotal + tipCollectedCash,
          // Note: expected_cash also accounts for card/check/credit deductions,
          // expenses, additions and tip payouts; see scale_breakdown for the full formula.
          cash_expenses: totalExpenses,
          expected_cash: expectedCash,
          actual_cash: actualCash,
          difference: difference
        },
        void_summary: {
          total: voidTotal,
          count: voidedInvoices.length
        },
        scale_breakdown: {
          computed_scale_amount: computedScaleAmount,
          total_scale_amount: totalScaleAmount,
          is_scale_amount_overridden: isScaleAmountOverridden,
          deductions: {
            card_payments: cardDeductions,
            transfer_payments: transferDeductions,
            mixed_payments: mixedDeductions,
            check_payments: checkDeductions,
            voided_invoices: voidedWeightedReturns,
            expenses: totalExpenses,
            credit_sales: creditTotal,
            discounts: weightedDiscounts,
            tips_paid: tipPaidFromCurrent,
            previous_tips_paid: tipPaidFromPrevious
          },
          total_deductions: deductions,
          after_deductions: afterDeductions,
          additions: {
            miscellaneous_sales: miscSales,
            settlements: totalSettlements,
            non_printed_sales: nonPrintedSales,
            non_weighted_sales: nonWeightedSales,
            tips_collected: tipCollectedTotal
          },
          total_additions: additions,
          cash_from_cashier: cashFromCashier
        },
        settlements: {
          total_amount: totalSettlements,
          count: settlementPayments.length,
          payments: settlementPayments
        },
        credit_sales_items: creditSalesItems,
        expense_items: expenseItems,
        tip_summary: {
          collected_total: tipCollectedTotal,
          collected_cash: tipCollectedCash,
          collected_card: tipCollectedCard,
          paid_total: tipPaidTotal,
          paid_from_previous: tipPaidFromPrevious,
          collected_items: shiftTips.map((tip) => ({
            tip_id: tip.id!,
            employee_name: tip.employee_name,
            amount: tip.amount,
            method: tip.method,
            invoice_id: tip.invoice_id ?? null,
            invoice_number: tip.invoice_number ?? null,
            bank_card_id: tip.bank_card_id ?? null,
            note: tip.note ?? null,
            created_at: tip.created_at ?? new Date().toISOString()
          })),
          payout_items: shiftTipPayouts.map((payout) => ({
            payout_id: payout.id!,
            tip_id: payout.tip_id,
            employee_name: payout.employee_name,
            amount: payout.amount,
            is_previous_shift: payout.tip_shift_id !== input.shift_id,
            invoice_number: payout.invoice_number ?? null,
            note: payout.note ?? null,
            created_at: payout.created_at ?? new Date().toISOString()
          }))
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
            else if (payment.method === 'credit' || payment.is_credit === 1)
              totalCredit += payment.amount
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

  getSalesByDateRange(
    startDate: string,
    endDate: string
  ): ServiceResult<
    Array<{
      date: string
      total_sales: number
      total_invoices: number
    }>
  > {
    try {
      const results: Array<{ date: string; total_sales: number; total_invoices: number }> = []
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

  getTopSellingProducts(
    startDate?: string,
    endDate?: string,
    limit: number = 10
  ): ServiceResult<
    Array<{
      product_id: number
      product_name: string
      total_quantity: number
      total_sales: number
    }>
  > {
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
      // @ts-expect-error Untyped function calls may not accept type arguments.
      const data = (models.invoiceItem as any)['_rawQuery']<{
        product_id: number
        product_name: string
        total_quantity: number
        total_sales: number
      }>(sql, params)

      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
  getShiftSalesByProduct(
    shiftId: number
  ): ServiceResult<
    Array<{ product_name: string; total_quantity: number; total_sales: number }>
  > {
    try {
      const sql = `
      SELECT
        ii.product_name,
        SUM(ii.quantity) as total_quantity,
        SUM(ii.total) as total_sales
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status = 'completed' AND i.shift_id = ?
      GROUP BY ii.product_id
      ORDER BY total_sales DESC
    `
      // @ts-expect-error Untyped function calls may not accept type arguments.
      const data = (models.invoiceItem as any)['_rawQuery']<{
        product_name: string
        total_quantity: number
        total_sales: number
      }>(sql, [shiftId])
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const reportService = new ReportService()