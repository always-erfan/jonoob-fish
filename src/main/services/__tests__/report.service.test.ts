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
import { reportService } from '../report.service'
import { checkService } from '../check.service'

let userId: number
let categoryId: number
let kgProductId: number
let gramProductId: number
let pieceProductId: number
let packageProductId: number
let bankCardId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-report-test-'))
  initDatabase()
  seedDefaultData()

  userId = models.user!.findByUsername('admin')!.id!
  categoryId = models.category!.findAll()[0].id!

  kgProductId = models.product!.create({
    name: 'ماهی قزل‌آلا',
    sku: 'REPORT-KG',
    category_id: categoryId,
    unit: 'kg',
    purchase_price: 70000,
    sale_price: 100000,
    current_stock: 100,
    min_stock: 1,
    active: 1
  })
  gramProductId = models.product!.create({
    name: 'میگوی وزنی',
    sku: 'REPORT-GRAM',
    category_id: categoryId,
    unit: 'gram',
    purchase_price: 1,
    sale_price: 2,
    current_stock: 10000,
    min_stock: 1,
    active: 1
  })
  pieceProductId = models.product!.create({
    name: 'نان',
    sku: 'REPORT-PIECE',
    category_id: categoryId,
    unit: 'piece',
    purchase_price: 30000,
    sale_price: 50000,
    current_stock: 100,
    min_stock: 1,
    active: 1
  })
  packageProductId = models.product!.create({
    name: 'سس بسته‌ای',
    sku: 'REPORT-PACKAGE',
    category_id: categoryId,
    unit: 'package',
    purchase_price: 10000,
    sale_price: 20000,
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
    DELETE FROM checks;
    DELETE FROM invoice_credit_payments;
    DELETE FROM customer_transactions;
    DELETE FROM activity_logs;
    DELETE FROM payments;
    DELETE FROM invoice_items;
    DELETE FROM invoices;
    DELETE FROM expenses;
    DELETE FROM shifts;
    DELETE FROM customers;
  `)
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

describe('ReportService.calculateScaleBreakdown', () => {
  it('computes scale total from weighted items only and reconciles cash accurately', () => {
    const shiftId = openShift(500000)

    const customerId = models.customer!.create({
      name: 'مشتری تست',
      phone: '09120000000',
      credit: 0,
      active: 1
    })

    const normalInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerId
    })
    models.invoiceItem!.create({
      invoice_id: normalInvoice.id,
      product_id: kgProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 2,
      unit_price: 100000,
      discount: 10000,
      total: 190000
    })
    models.invoiceItem!.create({
      invoice_id: normalInvoice.id,
      product_id: pieceProductId,
      product_name: 'نان',
      quantity: 1,
      unit_price: 50000,
      discount: 0,
      total: 50000
    })
    models.invoice!.complete(normalInvoice.id, {
      subtotal: 250000,
      discount: 10000,
      total: 240000
    })
    models.payment!.create({
      invoice_id: normalInvoice.id,
      customer_id: customerId,
      amount: 100000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })
    models.payment!.create({
      invoice_id: normalInvoice.id,
      customer_id: customerId,
      amount: 140000,
      method: 'card',
      bank_card_id: bankCardId,
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const gramInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: gramInvoice.id,
      product_id: gramProductId,
      product_name: 'میگوی وزنی',
      quantity: 250,
      unit_price: 2,
      discount: 0,
      total: 500
    })
    models.invoice!.complete(gramInvoice.id, {
      subtotal: 500,
      discount: 0,
      total: 500
    })
    models.payment!.create({
      invoice_id: gramInvoice.id,
      amount: 500,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const miscInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoice!.updateById(miscInvoice.id, { sale_type: 'miscellaneous' })
    models.invoiceItem!.create({
      invoice_id: miscInvoice.id,
      product_id: packageProductId,
      product_name: 'سس بسته‌ای',
      quantity: 1,
      unit_price: 30000,
      discount: 0,
      total: 30000
    })
    models.invoice!.complete(miscInvoice.id, {
      subtotal: 30000,
      discount: 0,
      total: 30000
    })
    models.payment!.create({
      invoice_id: miscInvoice.id,
      amount: 20000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })
    models.payment!.create({
      invoice_id: miscInvoice.id,
      amount: 10000,
      method: 'card',
      bank_card_id: bankCardId,
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const nonPrintedInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoice!.updateById(nonPrintedInvoice.id, { sale_type: 'non_printed' })
    models.invoice!.complete(nonPrintedInvoice.id, {
      subtotal: 15000,
      discount: 0,
      total: 15000
    })
    models.payment!.create({
      invoice_id: nonPrintedInvoice.id,
      amount: 15000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    // Cash and card debt settlements
    models.payment!.create({
      invoice_id: null,
      customer_id: customerId,
      amount: 40000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'credit_settlement'
    })
    models.payment!.create({
      invoice_id: null,
      customer_id: customerId,
      amount: 5000,
      method: 'card',
      bank_card_id: bankCardId,
      is_credit: 0,
      payment_purpose: 'credit_settlement'
    })

    models.expense!.create({
      shift_id: shiftId,
      amount: 20000,
      category: 'transport',
      description: 'کرایه حمل',
      user_id: userId
    })

    const result = reportService.generateShiftReport({
      shift_id: shiftId,
      actual_cash: 650000
    })

    expect(result.success).toBe(true)
    const report = result.data!
    const scale = report.scale_breakdown

    expect(scale.computed_scale_amount).toBe(200500)
    expect(scale.total_scale_amount).toBe(200500)
    expect(scale.is_scale_amount_overridden).toBe(false)

    expect(scale.deductions.card_payments).toBe(155000)
    expect(scale.deductions.transfer_payments).toBe(0)
    expect(scale.deductions.voided_invoices).toBe(0)
    expect(scale.deductions.expenses).toBe(20000)
    expect(scale.deductions.credit_sales).toBe(0)
    expect(scale.deductions.discounts).toBe(10000)
    expect(scale.total_deductions).toBe(185000)
    expect(scale.after_deductions).toBe(15500)

    expect(scale.additions.miscellaneous_sales).toBe(30000)
    expect(scale.additions.settlements).toBe(45000)
    expect(scale.additions.non_printed_sales).toBe(15000)
    expect(scale.additions.non_weighted_sales).toBe(50000)
    expect(scale.total_additions).toBe(140000)
    expect(scale.cash_from_cashier).toBe(155500)

    expect(report.cash_reconciliation.opening_cash).toBe(500000)
    expect(report.cash_reconciliation.cash_received).toBe(175500)
    expect(report.cash_reconciliation.cash_expenses).toBe(20000)
    expect(report.cash_reconciliation.expected_cash).toBe(655500)
    expect(report.cash_reconciliation.actual_cash).toBe(650000)
    expect(report.cash_reconciliation.difference).toBe(-5500)

    expect(report.bank_card_summary).toHaveLength(1)
    expect(report.bank_card_summary[0]).toMatchObject({
      bank_card_id: bankCardId,
      bank_name: 'ملت',
      total: 155000,
      count: 3
    })

    expect(report.payment_summary.cash.total).toBe(135500)
    expect(report.payment_summary.card.total).toBe(150000)
    expect(report.payment_summary.total_received).toBe(285500)

    expect(report.expense_items).toHaveLength(1)
    expect(report.expense_items[0]).toMatchObject({
      description: 'کرایه حمل',
      category: 'transport',
      amount: 20000
    })
    expect(report.credit_sales_items).toEqual([])

    expect(report.non_weighted_sales_items).toEqual([
      {
        product_id: pieceProductId,
        product_name: 'نان',
        unit: 'piece',
        total_quantity: 1,
        total_sales: 50000
      }
    ])
  })

  it('deducts weighted voided invoices without double counting cash', () => {
    const shiftId = openShift(100000)

    const completedInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: completedInvoice.id,
      product_id: kgProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 1,
      unit_price: 100000,
      discount: 0,
      total: 100000
    })
    models.invoice!.complete(completedInvoice.id, {
      subtotal: 100000,
      discount: 0,
      total: 100000
    })
    models.payment!.create({
      invoice_id: completedInvoice.id,
      amount: 100000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const voidedInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: voidedInvoice.id,
      product_id: kgProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 0.5,
      unit_price: 100000,
      discount: 0,
      total: 50000
    })
    models.invoice!.complete(voidedInvoice.id, {
      subtotal: 50000,
      discount: 0,
      total: 50000
    })
    models.invoice!.void(voidedInvoice.id, 'مرجوعی مشتری')

    const result = reportService.generateShiftReport({ shift_id: shiftId })
    expect(result.success).toBe(true)
    const report = result.data!
    const scale = report.scale_breakdown

    expect(scale.computed_scale_amount).toBe(150000)
    expect(scale.deductions.voided_invoices).toBe(50000)
    expect(scale.total_deductions).toBe(50000)
    expect(scale.cash_from_cashier).toBe(100000)
    expect(report.cash_reconciliation.expected_cash).toBe(200000)
    expect(report.void_summary).toEqual({ total: 50000, count: 1 })
  })

  it('lets the user override the auto-calculated scale total', () => {
    const shiftId = openShift(100000)

    const invoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: invoice.id,
      product_id: kgProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 2,
      unit_price: 100000,
      discount: 0,
      total: 200000
    })
    models.invoice!.complete(invoice.id, {
      subtotal: 200000,
      discount: 0,
      total: 200000
    })
    models.payment!.create({
      invoice_id: invoice.id,
      amount: 200000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const result = reportService.generateShiftReport({
      shift_id: shiftId,
      total_scale_amount: 180000,
      actual_cash: 280000
    })

    expect(result.success).toBe(true)
    const report = result.data!
    expect(report.scale_breakdown.computed_scale_amount).toBe(200000)
    expect(report.scale_breakdown.total_scale_amount).toBe(180000)
    expect(report.scale_breakdown.is_scale_amount_overridden).toBe(true)
    expect(report.scale_breakdown.cash_from_cashier).toBe(180000)
    expect(report.cash_reconciliation.expected_cash).toBe(280000)
    expect(report.cash_reconciliation.difference).toBe(0)
  })

  it('handles credit, transfer and outstanding credit correctly', () => {
    const shiftId = openShift(100000)
    const customerId = models.customer!.create({
      name: 'مشتری نسیه',
      phone: '09121111111',
      credit: 60000,
      active: 1
    })

    const invoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerId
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
    models.invoice!.complete(invoice.id, {
      subtotal: 100000,
      discount: 0,
      total: 100000
    })
    models.invoice!.updateById(invoice.id, { remaining_credit: 60000, paid_credit: 0 })
    models.payment!.create({
      invoice_id: invoice.id,
      customer_id: customerId,
      amount: 60000,
      method: 'credit',
      is_credit: 1,
      payment_purpose: 'new_invoice'
    })
    models.payment!.create({
      invoice_id: invoice.id,
      customer_id: customerId,
      amount: 40000,
      method: 'transfer',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const result = reportService.generateShiftReport({ shift_id: shiftId })
    expect(result.success).toBe(true)
    const report = result.data!
    const scale = report.scale_breakdown

    expect(scale.computed_scale_amount).toBe(100000)
    expect(scale.deductions.credit_sales).toBe(60000)
    expect(scale.deductions.transfer_payments).toBe(40000)
    expect(scale.cash_from_cashier).toBe(0)
    expect(report.cash_reconciliation.expected_cash).toBe(100000)
    expect(report.credit_summary.total_credit_sales).toBe(60000)
    expect(report.credit_summary.outstanding_credit).toBe(60000)
    expect(report.payment_summary.credit.total).toBe(60000)
    expect(report.payment_summary.transfer.total).toBe(40000)
    expect(report.payment_summary.total_received).toBe(40000)

    expect(report.credit_sales_items).toHaveLength(1)
    expect(report.credit_sales_items[0]).toMatchObject({
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_name: 'مشتری نسیه',
      sale_type: 'normal',
      credit_amount: 60000,
      remaining_credit: 60000,
      total: 100000
    })
  })

  it('records check sales and counts cleared checks in shift settlements and additions', () => {
    const shiftId = openShift(0)
    const customerId = models.customer!.create({
      name: 'مشتری چکی',
      phone: '09122222222',
      credit: 0,
      active: 1
    })

    const invoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerId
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
    models.invoice!.complete(invoice.id, {
      subtotal: 100000,
      discount: 0,
      total: 100000
    })
    const paymentId = models.payment!.create({
      invoice_id: invoice.id,
      customer_id: customerId,
      amount: 100000,
      method: 'check',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })
    const checkId = models.check!.create({
      customer_id: customerId,
      invoice_id: invoice.id,
      payment_id: paymentId,
      check_number: 'CHK-5001',
      bank_name: 'ملی',
      amount: 100000,
      registered_date: '2026-02-01',
      due_date: '2026-02-15'
    })

    const saleReport = reportService.generateShiftReport({ shift_id: shiftId }).data!
    expect(saleReport.payment_summary.check.total).toBe(100000)
    expect(saleReport.check_summary.total_check_sales).toBe(100000)
    expect(saleReport.scale_breakdown.deductions.check_payments).toBe(100000)
    expect(saleReport.scale_breakdown.cash_from_cashier).toBe(0)
    expect(saleReport.settlements?.count).toBe(0)

    const clearingShiftId = openShift(50000)
    const cleared = checkService.markCleared(checkId, clearingShiftId)
    expect(cleared.success).toBe(true)
    expect(cleared.data?.status).toBe('cleared')
    expect(cleared.data?.cleared_shift_id).toBe(clearingShiftId)

    const clearingReport = reportService.generateShiftReport({ shift_id: clearingShiftId }).data!
    expect(clearingReport.check_summary.total_check_settled).toBe(100000)
    expect(clearingReport.settlements).toMatchObject({
      total_amount: 100000,
      count: 1
    })
    expect(clearingReport.settlements?.payments[0]).toMatchObject({
      source: 'check',
      check_id: checkId,
      check_number: 'CHK-5001',
      customer_name: 'مشتری چکی',
      amount: 100000,
      method: 'check'
    })
    expect(clearingReport.scale_breakdown.additions.settlements).toBe(100000)
    expect(clearingReport.scale_breakdown.deductions.check_payments).toBe(100000)
    expect(clearingReport.scale_breakdown.cash_from_cashier).toBe(0)
    expect(clearingReport.cash_reconciliation.expected_cash).toBe(50000)
  })
})
