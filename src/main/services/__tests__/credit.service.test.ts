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
import { invoiceService } from '../invoice.service'
import { creditService } from '../credit.service'
import { checkService } from '../check.service'
import { reportService } from '../report.service'
import type { CreatePaymentInput } from '../../../shared/types'

let userId: number
let categoryId: number
let productId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-credit-test-'))
  initDatabase()
  seedDefaultData()

  userId = models.user!.findByUsername('admin')!.id!
  categoryId = models.category!.findAll()[0].id!
  productId = models.product!.create({
    name: 'ماهی قزل‌آلا',
    sku: 'CREDIT-FISH',
    category_id: categoryId,
    unit: 'kg',
    purchase_price: 70000,
    sale_price: 100000,
    current_stock: 100,
    min_stock: 1,
    active: 1
  })
})

beforeEach(() => {
  getDatabase().exec(`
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
  models.product!.setStock(productId, 100)
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

function createCustomer(name: string, phone: string): number {
  return models.customer!.create({
    name,
    phone,
    credit: 0,
    active: 1
  })
}

function openShift(openingCash = 0): number {
  return models.shift!.openShift({
    user_id: userId,
    type: 'morning',
    opening_cash: openingCash
  })
}

function createCompletedInvoice(options: {
  shiftId: number
  customerId: number
  total: number
  cashAmount: number
  creditAmount: number
}): number {
  const created = models.invoice!.create({
    shift_id: options.shiftId,
    user_id: userId,
    customer_id: options.customerId
  })
  models.invoiceItem!.create({
    invoice_id: created.id,
    product_id: productId,
    product_name: 'ماهی قزل‌آلا',
    quantity: 1,
    unit_price: options.total,
    discount: 0,
    total: options.total
  })

  const payments: CreatePaymentInput[] = []
  if (options.cashAmount > 0) {
    payments.push({
      invoice_id: created.id,
      customer_id: options.customerId,
      amount: options.cashAmount,
      method: 'cash' as const,
      is_credit: 0,
      payment_purpose: 'new_invoice' as const
    })
  }
  if (options.creditAmount > 0) {
    payments.push({
      invoice_id: created.id,
      customer_id: options.customerId,
      amount: options.creditAmount,
      method: 'credit' as const,
      is_credit: 1,
      payment_purpose: 'new_invoice' as const
    })
  }

  const result = invoiceService.complete({
    invoice_id: created.id,
    totals: { subtotal: options.total, discount: 0, total: options.total },
    payments
  })
  expect(result.success).toBe(true)
  return created.id
}

describe('CreditService settlements', () => {
  it('settles a partial-credit invoice and removes it from outstanding invoices when fully paid', () => {
    const shiftId = openShift()
    const customerId = createCustomer('مشتری نسیه', '09120001001')
    const invoiceId = createCompletedInvoice({
      shiftId,
      customerId,
      total: 100000,
      cashAmount: 40000,
      creditAmount: 60000
    })

    let outstanding = creditService.getCreditInvoices(customerId).data!
    expect(outstanding).toHaveLength(1)
    expect(outstanding[0]).toMatchObject({
      invoice_id: invoiceId,
      total: 100000,
      paid: 0,
      remaining: 60000
    })

    const first = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 20000,
      shift_id: shiftId,
      user_id: userId,
      method: 'cash'
    })
    expect(first.success).toBe(true)

    const invoiceAfterFirst = models.invoice!.findById(invoiceId)!
    expect(invoiceAfterFirst.paid_credit).toBe(20000)
    expect(invoiceAfterFirst.remaining_credit).toBe(40000)
    outstanding = creditService.getCreditInvoices(customerId).data!
    expect(outstanding).toHaveLength(1)
    expect(outstanding[0].remaining).toBe(40000)

    const second = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 40000,
      shift_id: shiftId,
      user_id: userId,
      method: 'cash'
    })
    expect(second.success).toBe(true)

    const invoiceAfterSecond = models.invoice!.findById(invoiceId)!
    expect(invoiceAfterSecond.paid_credit).toBe(60000)
    expect(invoiceAfterSecond.remaining_credit).toBe(0)
    expect(models.customer!.findById(customerId)?.credit).toBe(0)
    expect(creditService.getCreditInvoices(customerId).data).toHaveLength(0)
  })

  it('validates the selected invoice amount against its remaining credit', () => {
    const shiftId = openShift()
    const customerId = createCustomer('مشتری دو فاکتوری', '09120001002')
    const firstInvoiceId = createCompletedInvoice({
      shiftId,
      customerId,
      total: 50000,
      cashAmount: 0,
      creditAmount: 50000
    })
    createCompletedInvoice({
      shiftId,
      customerId,
      total: 70000,
      cashAmount: 0,
      creditAmount: 70000
    })

    const result = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 60000,
      shift_id: shiftId,
      user_id: userId,
      method: 'cash',
      target_invoice_ids: [firstInvoiceId]
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain('بیشتر از بدهی')

    const stillOutstanding = creditService.getCreditInvoices(customerId).data!
    expect(stillOutstanding).toHaveLength(2)
    expect(models.customer!.findById(customerId)?.credit).toBe(120000)
  })

  it('creates a pending check for check settlements and counts it on the clearing shift', () => {
    const shiftId = openShift(0)
    const customerId = createCustomer('مشتری چکی', '09120001003')
    createCompletedInvoice({
      shiftId,
      customerId,
      total: 100000,
      cashAmount: 0,
      creditAmount: 100000
    })

    const settlement = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 100000,
      shift_id: shiftId,
      user_id: userId,
      method: 'check',
      check: {
        check_number: 'CHK-9001',
        bank_name: 'ملی',
        registered_date: '2026-02-01',
        due_date: '2026-02-15',
        notes: 'چک تسویه نسیه'
      }
    })
    expect(settlement.success).toBe(true)

    const paymentId = settlement.data!.payment_id
    const check = models.check!.findByPayment(paymentId)
    expect(check).toMatchObject({
      customer_id: customerId,
      invoice_id: null,
      payment_id: paymentId,
      check_number: 'CHK-9001',
      bank_name: 'ملی',
      amount: 100000,
      registered_date: '2026-02-01',
      due_date: '2026-02-15',
      status: 'pending'
    })
    expect(check?.id).toBeTruthy()
    expect(creditService.getCreditInvoices(customerId).data).toHaveLength(0)
    expect(models.customer!.findById(customerId)?.credit).toBe(0)

    const settlementShiftReport = reportService.generateShiftReport({ shift_id: shiftId }).data!
    expect(settlementShiftReport.settlements?.count).toBe(0)
    expect(settlementShiftReport.settlements?.total_amount).toBe(0)
    expect(settlementShiftReport.credit_summary.total_credit_settled).toBe(0)

    const clearingShiftId = openShift(50000)
    expect(checkService.markCleared(check!.id!, clearingShiftId).success).toBe(true)

    const clearingReport = reportService.generateShiftReport({
      shift_id: clearingShiftId
    }).data!
    expect(clearingReport.check_summary.total_check_settled).toBe(100000)
    expect(clearingReport.credit_summary.total_credit_settled).toBe(0)
    expect(clearingReport.settlements?.total_amount).toBe(100000)
    expect(clearingReport.settlements?.count).toBe(1)
    expect(clearingReport.settlements?.payments[0]).toMatchObject({
      source: 'check',
      check_id: check!.id,
      check_number: 'CHK-9001',
      due_date: '2026-02-15',
      customer_name: 'مشتری چکی',
      amount: 100000,
      method: 'check'
    })
    expect(clearingReport.scale_breakdown.additions.settlements).toBe(100000)
    expect(clearingReport.scale_breakdown.deductions.check_payments).toBe(100000)
    expect(clearingReport.scale_breakdown.cash_from_cashier).toBe(0)
    expect(clearingReport.cash_reconciliation.expected_cash).toBe(50000)
  })

  it('rejects check settlements with invalid check details', () => {
    const shiftId = openShift()
    const customerId = createCustomer('مشتری نامعتبر', '09120001004')
    createCompletedInvoice({
      shiftId,
      customerId,
      total: 50000,
      cashAmount: 0,
      creditAmount: 50000
    })

    const missingNumber = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 50000,
      shift_id: shiftId,
      user_id: userId,
      method: 'check',
      check: {
        check_number: '   ',
        registered_date: '2026-02-01',
        due_date: '2026-02-10'
      }
    })
    expect(missingNumber.success).toBe(false)
    expect(missingNumber.error).toContain('شماره چک')

    const invalidDueDate = creditService.receiveCreditPayment({
      customer_id: customerId,
      amount: 50000,
      shift_id: shiftId,
      user_id: userId,
      method: 'check',
      check: {
        check_number: 'CHK-100',
        registered_date: '2026-02-10',
        due_date: '2026-02-01'
      }
    })
    expect(invalidDueDate.success).toBe(false)
    expect(invalidDueDate.error).toContain('سررسید')
    expect(models.check!.findAll()).toHaveLength(0)
    expect(creditService.getCreditInvoices(customerId).data).toHaveLength(1)
  })
})
