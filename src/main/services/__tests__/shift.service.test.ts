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
import { shiftService } from '../shift.service'

let userId: number
let categoryId: number
let productId: number
let bankCardId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-shift-test-'))
  initDatabase()
  seedDefaultData()

  userId = models.user!.findByUsername('admin')!.id!
  categoryId = models.category!.findAll()[0].id!
  productId = models.product!.create({
    name: 'ماهی قزل‌آلا',
    sku: 'TEST-FISH',
    category_id: categoryId,
    unit: 'kg',
    purchase_price: 40000,
    sale_price: 50000,
    current_stock: 20,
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

describe('ShiftService pagination', () => {
  it('paginates and sorts shifts on the server', () => {
    const ids: number[] = []
    for (let i = 1; i <= 5; i++) {
      const id = models.shift!.openShift({
        user_id: userId,
        type: i % 2 === 0 ? 'evening' : 'morning',
        opening_cash: i * 100000
      })
      const start = new Date(Date.UTC(2026, 0, i, 8, 0, 0)).toISOString()
      models.shift!.updateById(id, {
        start_time: start,
        end_time: i === 5 ? null : new Date(Date.UTC(2026, 0, i, 16, 0, 0)).toISOString(),
        status: i === 5 ? 'open' : 'closed',
        closing_cash: i * 10000,
        expected_cash: i * 5000
      })
      ids.push(id)
    }

    const firstPage = shiftService.getPaginated({
      page: 1,
      pageSize: 2,
      sortBy: 'start_time',
      sortOrder: 'desc'
    })
    expect(firstPage.success).toBe(true)
    expect(firstPage.data?.total).toBe(5)
    expect(firstPage.data?.totalPages).toBe(3)
    expect(firstPage.data?.page).toBe(1)
    expect(firstPage.data?.pageSize).toBe(2)
    expect(firstPage.data?.items.map((shift) => shift.id)).toEqual([ids[4], ids[3]])

    const secondPage = shiftService.getPaginated({
      page: 2,
      pageSize: 2,
      sortBy: 'start_time',
      sortOrder: 'desc'
    })
    expect(secondPage.data?.items.map((shift) => shift.id)).toEqual([ids[2], ids[1]])

    const lastPage = shiftService.getPaginated({
      page: 3,
      pageSize: 2,
      sortBy: 'start_time',
      sortOrder: 'desc'
    })
    expect(lastPage.data?.items.map((shift) => shift.id)).toEqual([ids[0]])

    const cheapestFirst = shiftService.getPaginated({
      page: 1,
      pageSize: 2,
      sortBy: 'opening_cash',
      sortOrder: 'asc'
    })
    expect(cheapestFirst.data?.items.map((shift) => shift.id)).toEqual([ids[0], ids[1]])

    const largestDifference = shiftService.getPaginated({
      page: 1,
      pageSize: 2,
      sortBy: 'difference',
      sortOrder: 'desc'
    })
    expect(largestDifference.data?.items.map((shift) => shift.id)).toEqual([ids[4], ids[3]])

    const defaults = shiftService.getPaginated({})
    expect(defaults.data?.page).toBe(1)
    expect(defaults.data?.pageSize).toBe(10)
    expect(defaults.data?.items).toHaveLength(5)
    expect(defaults.data?.items[0].id).toBe(ids[4])
  })
})

describe('ShiftService details', () => {
  it('returns invoices, payments, expenses and activity for a closed shift', () => {
    const customerId = models.customer!.create({
      name: 'مشتری تست',
      phone: '09120000000',
      credit: 0,
      active: 1
    })

    const opened = shiftService.openShift({
      user_id: userId,
      type: 'morning',
      opening_cash: 500000
    })
    expect(opened.success).toBe(true)
    const shiftId = opened.data!.id

    const completedInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerId
    })
    models.invoiceItem!.create({
      invoice_id: completedInvoice.id,
      product_id: productId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 2,
      unit_price: 50000,
      discount: 0,
      total: 100000
    })
    models.invoice!.complete(completedInvoice.id, {
      subtotal: 100000,
      discount: 5000,
      total: 95000
    })
    models.payment!.create({
      invoice_id: completedInvoice.id,
      customer_id: customerId,
      amount: 55000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })
    models.payment!.create({
      invoice_id: completedInvoice.id,
      customer_id: customerId,
      amount: 40000,
      method: 'card',
      bank_card_id: bankCardId,
      card_number_masked: '****7890',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })

    const voidedInvoice = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerId
    })
    models.invoiceItem!.create({
      invoice_id: voidedInvoice.id,
      product_id: productId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 1,
      unit_price: 30000,
      discount: 0,
      total: 30000
    })
    models.invoice!.complete(voidedInvoice.id, {
      subtotal: 30000,
      discount: 0,
      total: 30000
    })
    models.invoice!.void(voidedInvoice.id, 'اشتباه در ثبت')

    models.expense!.create({
      shift_id: shiftId,
      amount: 12000,
      category: 'transport',
      description: 'کرایه حمل',
      user_id: userId
    })
    models.activityLog!.create({
      user_id: userId,
      shift_id: shiftId,
      action: 'COMPLETE_INVOICE',
      entity_type: 'invoice',
      entity_id: completedInvoice.id,
      details: 'Invoice completed'
    })

    const closed = shiftService.closeShift(shiftId, {
      closing_cash: 543000,
      expected_cash: 538000
    })
    expect(closed.success).toBe(true)

    const result = shiftService.getDetails(shiftId)
    expect(result.success).toBe(true)
    const detail = result.data!
    expect(detail.shift.id).toBe(shiftId)
    expect(detail.shift.status).toBe('closed')

    expect(detail.report).not.toBeNull()
    const report = detail.report!
    expect(report.sales_summary.total_invoices).toBe(1)
    expect(report.sales_summary.total_voided).toBe(1)
    expect(report.sales_summary.subtotal).toBe(100000)
    expect(report.sales_summary.discount).toBe(5000)
    expect(report.sales_summary.net_sales).toBe(95000)
    expect(report.payment_summary.cash.total).toBe(55000)
    expect(report.payment_summary.card.total).toBe(40000)
    expect(report.payment_summary.total_received).toBe(95000)
    expect(report.bank_card_summary).toHaveLength(1)
    expect(report.bank_card_summary[0].bank_name).toBe('ملت')
    expect(report.bank_card_summary[0].total).toBe(40000)
    expect(report.expense_summary.total).toBe(12000)
    expect(report.expense_summary.count).toBe(1)
    expect(report.void_summary.total).toBe(30000)
    expect(report.void_summary.count).toBe(1)
    expect(report.cash_reconciliation.actual_cash).toBe(543000)
    expect(report.sales_by_product).toHaveLength(1)
    expect(report.sales_by_product[0].total_sales).toBe(100000)

    expect(detail.invoices).toHaveLength(2)
    const completedDetail = detail.invoices.find(
      (invoice) => invoice.id === completedInvoice.id
    )!
    expect(completedDetail.customer_name).toBe('مشتری تست')
    expect(completedDetail.items).toHaveLength(1)
    expect(completedDetail.payments).toHaveLength(2)
    expect(completedDetail.payments.find((payment) => payment.method === 'card')?.bank_card_name).toBe(
      'ملت'
    )
    expect(completedDetail.payments.reduce((sum, payment) => sum + payment.amount, 0)).toBe(95000)
    const voidedDetail = detail.invoices.find((invoice) => invoice.id === voidedInvoice.id)!
    expect(voidedDetail.status).toBe('voided')
    expect(voidedDetail.notes).toBe('اشتباه در ثبت')

    expect(detail.expenses).toHaveLength(1)
    expect(detail.expenses[0].description).toBe('کرایه حمل')
    expect(detail.expenses[0].amount).toBe(12000)

    expect(detail.activity_logs).toHaveLength(1)
    expect(detail.activity_logs[0].action).toBe('COMPLETE_INVOICE')
    expect(detail.activity_logs[0].user_name).toBe('مدیر سیستم')
  })

  it('fails for an unknown shift', () => {
    const result = shiftService.getDetails(999999)
    expect(result.success).toBe(false)
    expect(result.error).toBe('Shift not found')
  })
})
