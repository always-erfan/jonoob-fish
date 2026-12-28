import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'

const testState = vi.hoisted(() => ({
  userDataDir: ''
}))

vi.mock('electron', () => ({
  app: {
    getPath: () => testState.userDataDir
  }
}))

import { initDatabase, getDatabase, closeDatabase, seedDefaultData, models } from '../../database'
import { tipService } from '../tip.service'
import { invoiceService } from '../invoice.service'
import { reportService } from '../report.service'

let userId: number
let categoryId: number
let kgProductId: number
let bankCardId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-tip-test-'))
  initDatabase()
  seedDefaultData()

  userId = models.user!.findByUsername('admin')!.id!
  categoryId = models.category!.findAll()[0].id!

  kgProductId = models.product!.create({
    name: 'ماهی قزل‌آلا',
    sku: 'TIP-KG',
    category_id: categoryId,
    unit: 'kg',
    purchase_price: 70000,
    sale_price: 100000,
    current_stock: 100,
    min_stock: 1,
    active: 1
  })

  bankCardId = models.bankCard!.create({
    bank_name: 'ملت',
    card_number: '6037991234567890',
    holder_name: 'ماهی جنوب',
    active: 1
  })
})

beforeEach(() => {
  getDatabase().exec(`
    DELETE FROM tip_payouts;
    DELETE FROM tips;
    DELETE FROM checks;
    DELETE FROM invoice_credit_payments;
    DELETE FROM customer_transactions;
    DELETE FROM activity_logs;
    DELETE FROM inventory_movements;
    DELETE FROM payments;
    DELETE FROM invoice_items;
    DELETE FROM invoices;
    DELETE FROM expenses;
    DELETE FROM shifts;
    DELETE FROM customers;
  `)
  models.product!.setStock(kgProductId, 100)
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

function openShift(openingCash: number): number {
  return models.shift!.openShift({
    user_id: userId,
    type: 'morning',
    opening_cash: openingCash
  })
}

function closeShift(shiftId: number, closingCash: number, expectedCash: number): void {
  models.shift!.closeShift(shiftId, {
    closing_cash: closingCash,
    expected_cash: expectedCash
  })
}

function createCompletedInvoice(options: {
  shiftId: number
  quantity?: number
  total?: number
  paymentMethod?: 'cash' | 'card'
  tips?: Array<{
    employee_name: string
    amount: number
    method: 'cash' | 'card'
    bank_card_id?: number | null
    note?: string | null
    pay_immediately?: boolean
  }>
}) {
  const quantity = options.quantity ?? 1
  const total = options.total ?? quantity * 100000
  const invoice = models.invoice!.create({
    shift_id: options.shiftId,
    user_id: userId
  })
  models.invoiceItem!.create({
    invoice_id: invoice.id,
    product_id: kgProductId,
    product_name: 'ماهی قزل‌آلا',
    quantity,
    unit_price: 100000,
    discount: 0,
    total
  })

  const method = options.paymentMethod ?? 'cash'
  return invoiceService.complete({
    invoice_id: invoice.id,
    totals: { subtotal: total, discount: 0, total },
    payments: [
      {
        invoice_id: invoice.id,
        customer_id: null,
        amount: total,
        method,
        bank_card_id: method === 'card' ? bankCardId : null,
        trace_number: null,
        card_number_masked: null,
        is_credit: 0,
        payment_purpose: 'new_invoice'
      }
    ],
    tips: options.tips
  })
}

describe('TipService validations', () => {
  it('rejects invalid tip input and missing open shift', () => {
    const noShift = tipService.createTip({
      employee_name: 'علی',
      amount: 10000,
      method: 'cash'
    })
    expect(noShift.success).toBe(false)

    const shiftId = openShift(100000)

    expect(
      tipService.createTip({ shift_id: shiftId, employee_name: ' ', amount: 10000, method: 'cash' })
        .success
    ).toBe(false)
    expect(
      tipService.createTip({ shift_id: shiftId, employee_name: 'علی', amount: 0, method: 'cash' })
        .success
    ).toBe(false)
    expect(
      tipService.createTip({
        shift_id: shiftId,
        employee_name: 'علی',
        amount: 10000,
        method: 'card',
        bank_card_id: null
      }).success
    ).toBe(false)
    expect(
      tipService.createTip({
        shift_id: shiftId,
        employee_name: 'علی',
        amount: 10000,
        method: 'card',
        bank_card_id: 999999
      }).success
    ).toBe(false)

    const valid = tipService.createTip({
      shift_id: shiftId,
      employee_name: '  علی  ',
      amount: 10000,
      method: 'cash',
      note: '  تست  '
    })
    expect(valid.success).toBe(true)

    const tip = models.tip!.findById(valid.data!.id)!
    expect(tip.employee_name).toBe('علی')
    expect(tip.note).toBe('تست')
    expect(tip.remaining_amount).toBe(10000)
    expect(tip.status).toBe('unpaid')

    closeShift(shiftId, 100000, 100000)
    expect(
      tipService.createTip({
        shift_id: shiftId,
        employee_name: 'علی',
        amount: 5000,
        method: 'cash'
      }).success
    ).toBe(false)
  })
})

describe('TipService lifecycle and shift reporting', () => {
  it('carries unpaid tips forward and records later payout as نسیه از انعام قبل', () => {
    const shift1 = openShift(100000)
    const completed = createCompletedInvoice({
      shiftId: shift1,
      tips: [
        {
          employee_name: 'علی',
          amount: 20000,
          method: 'cash',
          pay_immediately: false
        }
      ]
    })
    expect(completed.success).toBe(true)

    const tip = models.tip!.findAll()[0]
    expect(tip.invoice_id).toBeTruthy()
    expect(tip.invoice_number).toBeTruthy()
    expect(tip.remaining_amount).toBe(20000)
    expect(models.tip!.getOutstandingTotal()).toBe(20000)

    const overview1 = tipService.getOverview(shift1)
    expect(overview1.success).toBe(true)
    expect(overview1.data!.outstanding_total).toBe(20000)
    expect(overview1.data!.employees).toHaveLength(1)
    expect(overview1.data!.employees[0]).toMatchObject({
      employee_name: 'علی',
      total_amount: 20000,
      paid_amount: 0,
      remaining_amount: 20000,
      unpaid_count: 1
    })
    expect(overview1.data!.current_shift).toMatchObject({
      collected_total: 20000,
      collected_cash: 20000,
      collected_card: 0,
      paid_total: 0,
      paid_from_previous: 0
    })

    const report1 = reportService.generateShiftReport({ shift_id: shift1 }).data!
    expect(report1.scale_breakdown.additions.tips_collected).toBe(20000)
    expect(report1.scale_breakdown.additions.tips_collected).toBe(20000)
    expect(report1.scale_breakdown.total_additions).toBe(20000)
    expect(report1.scale_breakdown.deductions.tips_paid).toBe(0)
    expect(report1.scale_breakdown.deductions.previous_tips_paid).toBe(0)
    expect(report1.scale_breakdown.total_deductions).toBe(0)
    expect(report1.scale_breakdown.cash_from_cashier).toBe(120000)
    expect(report1.cash_reconciliation.expected_cash).toBe(220000)
    expect(report1.tip_summary.collected_total).toBe(20000)
    expect(report1.tip_summary.collected_cash).toBe(20000)
    expect(report1.tip_summary.collected_card).toBe(0)
    expect(report1.tip_summary.paid_total).toBe(0)
    expect(report1.tip_summary.paid_from_previous).toBe(0)
    expect(report1.tip_summary.collected_items).toHaveLength(1)
    expect(report1.tip_summary.collected_items[0]).toMatchObject({
      employee_name: 'علی',
      amount: 20000,
      method: 'cash'
    })
    expect(report1.tip_summary.payout_items).toHaveLength(0)

    closeShift(shift1, 220000, 220000)
    const shift2 = openShift(220000)

    expect(
      tipService.settleTips({
        shift_id: shift2,
        employee_name: 'کسی دیگر',
        amount: 1000
      }).success
    ).toBe(false)
    expect(
      tipService.settleTips({
        shift_id: shift2,
        employee_name: 'علی',
        amount: 25000
      }).success
    ).toBe(false)

    const partial = tipService.settleTips({
      shift_id: shift2,
      employee_name: 'علی',
      amount: 12000,
      note: 'پرداخت بخشی'
    })
    expect(partial.success).toBe(true)
    expect(partial.data).toEqual({ paid_amount: 12000, remaining_amount: 8000 })
    expect(models.tip!.findById(tip.id!)!.remaining_amount).toBe(8000)
    expect(models.tip!.findById(tip.id!)!.status).toBe('partial')

    const report2Partial = reportService.generateShiftReport({ shift_id: shift2 }).data!
    expect(report2Partial.scale_breakdown.deductions.tips_paid).toBe(0)
    expect(report2Partial.scale_breakdown.deductions.previous_tips_paid).toBe(12000)
    expect(report2Partial.scale_breakdown.total_deductions).toBe(12000)
    expect(report2Partial.scale_breakdown.cash_from_cashier).toBe(-12000)
    expect(report2Partial.cash_reconciliation.expected_cash).toBe(208000)
    expect(report2Partial.tip_summary.paid_total).toBe(12000)
    expect(report2Partial.tip_summary.paid_from_previous).toBe(12000)
    expect(report2Partial.tip_summary.payout_items).toHaveLength(1)
    expect(report2Partial.tip_summary.payout_items[0]).toMatchObject({
      employee_name: 'علی',
      amount: 12000,
      is_previous_shift: true,
      invoice_number: expect.any(String)
    })

    const full = tipService.settleTips({
      shift_id: shift2,
      employee_name: 'علی',
      amount: 8000
    })
    expect(full.success).toBe(true)
    expect(full.data).toEqual({ paid_amount: 8000, remaining_amount: 0 })
    expect(models.tip!.findById(tip.id!)!.status).toBe('paid')

    const report2Full = reportService.generateShiftReport({ shift_id: shift2 }).data!
    expect(report2Full.scale_breakdown.deductions.previous_tips_paid).toBe(20000)
    expect(report2Full.scale_breakdown.cash_from_cashier).toBe(-20000)
    expect(report2Full.cash_reconciliation.expected_cash).toBe(200000)
    expect(report2Full.tip_summary.payout_items).toHaveLength(2)

    const overview2 = tipService.getOverview(shift2)
    expect(overview2.data!.outstanding_total).toBe(0)
    expect(overview2.data!.employees).toHaveLength(0)
  })

  it('keeps same-shift, card and previous-shift tip effects balanced in the report', () => {
    const shift1 = openShift(100000)

    const immediateCash = tipService.createTip({
      shift_id: shift1,
      employee_name: 'رضا',
      amount: 5000,
      method: 'cash',
      pay_immediately: true
    })
    expect(immediateCash.success).toBe(true)

    const cardTip = tipService.createTip({
      shift_id: shift1,
      employee_name: 'سارا',
      amount: 4000,
      method: 'card',
      bank_card_id: bankCardId
    })
    expect(cardTip.success).toBe(true)

    const report1 = reportService.generateShiftReport({ shift_id: shift1 }).data!
    expect(report1.scale_breakdown.additions.tips_collected).toBe(9000)
    expect(report1.scale_breakdown.total_additions).toBe(9000)
    expect(report1.scale_breakdown.deductions.card_payments).toBe(4000)
    expect(report1.scale_breakdown.deductions.tips_paid).toBe(5000)
    expect(report1.scale_breakdown.deductions.previous_tips_paid).toBe(0)
    expect(report1.scale_breakdown.total_deductions).toBe(9000)
    expect(report1.scale_breakdown.cash_from_cashier).toBe(0)
    expect(report1.cash_reconciliation.expected_cash).toBe(100000)
    expect(report1.bank_card_summary).toHaveLength(1)
    expect(report1.bank_card_summary[0]).toMatchObject({
      bank_card_id: bankCardId,
      total: 4000,
      count: 1
    })
    expect(report1.tip_summary.collected_total).toBe(9000)
    expect(report1.tip_summary.collected_cash).toBe(5000)
    expect(report1.tip_summary.collected_card).toBe(4000)
    expect(report1.tip_summary.paid_total).toBe(5000)
    expect(report1.tip_summary.paid_from_previous).toBe(0)
    expect(report1.tip_summary.payout_items).toHaveLength(1)
    expect(report1.tip_summary.payout_items[0].is_previous_shift).toBe(false)
    expect(models.tip!.getOutstandingTotal()).toBe(4000)

    closeShift(shift1, 100000, 100000)
    const shift2 = openShift(100000)

    const settled = tipService.settleTips({
      shift_id: shift2,
      employee_name: 'سارا',
      amount: 4000
    })
    expect(settled.success).toBe(true)

    const report2 = reportService.generateShiftReport({ shift_id: shift2 }).data!
    expect(report2.scale_breakdown.deductions.card_payments).toBe(0)
    expect(report2.scale_breakdown.deductions.previous_tips_paid).toBe(4000)
    expect(report2.scale_breakdown.cash_from_cashier).toBe(-4000)
    expect(report2.cash_reconciliation.expected_cash).toBe(96000)
    expect(report2.tip_summary.paid_from_previous).toBe(4000)
    expect(models.tip!.getOutstandingTotal()).toBe(0)
  })

  it('rolls back invoice completion when tip data is invalid', () => {
    const shiftId = openShift(100000)
    const invoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: invoice.id,
      product_id: kgProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 1,
      unit_price: 100000,
      discount: 0,
      total: 100000
    })

    const result = invoiceService.complete({
      invoice_id: invoice.id,
      totals: { subtotal: 100000, discount: 0, total: 100000 },
      payments: [
        {
          invoice_id: invoice.id,
          customer_id: null,
          amount: 100000,
          method: 'cash',
          bank_card_id: null,
          trace_number: null,
          card_number_masked: null,
          is_credit: 0,
          payment_purpose: 'new_invoice'
        }
      ],
      tips: [
        {
          employee_name: '',
          amount: 10000,
          method: 'cash'
        }
      ]
    })

    expect(result.success).toBe(false)
    expect(models.invoice!.findById(invoice.id)!.status).toBe('draft')
    expect(models.payment!.findByInvoice(invoice.id)).toHaveLength(0)
    expect(models.tip!.findAll()).toHaveLength(0)
    expect(models.product!.findById(kgProductId)!.current_stock).toBe(100)
  })
})
