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
import { customerService } from '../customer.service'
import { reportService } from '../report.service'

let userId: number
let shiftId: number
let categoryId: number
let fishProductId: number
let breadProductId: number
let bankCardId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-invoice-test-'))
  initDatabase()
  seedDefaultData()

  userId = models.user!.findByUsername('admin')!.id!
  categoryId = models.category!.findAll()[0].id!

  fishProductId = models.product!.create({
    name: 'ماهی قزل‌آلا',
    sku: 'INV-FISH',
    category_id: categoryId,
    unit: 'kg',
    purchase_price: 70000,
    sale_price: 100000,
    current_stock: 20,
    min_stock: 1,
    active: 1
  })
  breadProductId = models.product!.create({
    name: 'نان',
    sku: 'INV-BREAD',
    category_id: categoryId,
    unit: 'piece',
    purchase_price: 10000,
    sale_price: 20000,
    current_stock: 50,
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
  models.product!.setStock(fishProductId, 20)
  models.product!.setStock(breadProductId, 50)
  shiftId = models.shift!.openShift({
    user_id: userId,
    type: 'morning',
    opening_cash: 100000
  })
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

function createCustomer(name: string, phone: string, address = ''): number {
  return models.customer!.create({
    name,
    phone,
    address,
    credit: 0,
    active: 1
  })
}

function createCompletedInvoice(options: {
  customerId?: number
  items: Array<{
    productId: number
    productName: string
    quantity: number
    unitPrice: number
    discount: number
  }>
  payments: Array<{
    amount: number
    method: 'cash' | 'card' | 'credit' | 'transfer' | 'mixed' | 'check'
    bankCardId?: number
    isCredit?: number
    check?: {
      check_number: string
      bank_name?: string | null
      registered_date: string
      due_date: string
      notes?: string | null
    }
  }>
  saleType?: 'normal' | 'miscellaneous' | 'non_printed'
  createdAt?: string
  tips?: Array<{
    employee_name: string
    amount: number
    method: 'cash' | 'card'
    bank_card_id?: number | null
    note?: string | null
    pay_immediately?: boolean
  }>
}): { id: number; invoiceNumber: string } {
  const created = models.invoice!.create({
    shift_id: shiftId,
    user_id: userId,
    customer_id: options.customerId,
    sale_type: options.saleType
  })
  const subtotal = options.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const discount = options.items.reduce((sum, item) => sum + item.discount, 0)
  const total = subtotal - discount

  for (const item of options.items) {
    models.invoiceItem!.create({
      invoice_id: created.id,
      product_id: item.productId,
      product_name: item.productName,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      discount: item.discount,
      total: item.quantity * item.unitPrice - item.discount
    })
  }

  const completed = invoiceService.complete({
    invoice_id: created.id,
    totals: { subtotal, discount, total },
    payments: options.payments.map((payment) => ({
      invoice_id: created.id,
      customer_id: options.customerId ?? null,
      amount: payment.amount,
      method: payment.method,
      bank_card_id: payment.bankCardId ?? null,
      is_credit: payment.isCredit ?? 0,
      payment_purpose: 'new_invoice',
      check: payment.check
    })),
    tips: options.tips
  })
  expect(completed.success).toBe(true)

  if (options.createdAt) {
    models.invoice!.updateById(created.id, { created_at: options.createdAt })
  }

  return { id: created.id, invoiceNumber: created.invoice_number }
}

describe('InvoiceService pagination and filters', () => {
  it('paginates invoices and supports search and date filters', () => {
    const customerA = createCustomer('علی رضایی', '09120000001', 'بندرعباس')
    const customerB = createCustomer('مریم احمدی', '09120000002', 'قشم')

    const first = createCompletedInvoice({
      customerId: customerA,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 100000, method: 'cash' }],
      createdAt: '2026-01-05T08:00:00.000Z'
    })
    const second = createCompletedInvoice({
      customerId: customerB,
      items: [
        {
          productId: breadProductId,
          productName: 'نان',
          quantity: 2,
          unitPrice: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 40000, method: 'card', bankCardId }],
      createdAt: '2026-01-12T09:30:00.000Z'
    })
    const third = createCompletedInvoice({
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 2,
          unitPrice: 100000,
          discount: 10000
        }
      ],
      payments: [{ amount: 190000, method: 'cash' }],
      saleType: 'miscellaneous',
      createdAt: '2026-01-20T10:00:00.000Z'
    })
    const voided = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId,
      customer_id: customerA
    })
    models.invoiceItem!.create({
      invoice_id: voided.id,
      product_id: breadProductId,
      product_name: 'نان',
      quantity: 1,
      unit_price: 20000,
      discount: 0,
      total: 20000
    })
    models.invoice!.complete(voided.id, { subtotal: 20000, discount: 0, total: 20000 })
    models.invoice!.void(voided.id, 'آزمایشی')
    models.invoice!.updateById(voided.id, { created_at: '2026-01-25T11:00:00.000Z' })

    const page1 = invoiceService.getPaginated({ page: 1, pageSize: 2 })
    expect(page1.success).toBe(true)
    expect(page1.data?.total).toBe(4)
    expect(page1.data?.totalPages).toBe(2)
    expect(page1.data?.items.map((item) => item.id)).toEqual([voided.id, third.id])
    expect(page1.data?.items[0].item_count).toBe(1)
    expect(page1.data?.items[0].customer_name).toBe('علی رضایی')
    expect(page1.data?.items[0].customer_phone).toBe('09120000001')

    const page2 = invoiceService.getPaginated({ page: 2, pageSize: 2 })
    expect(page2.data?.items.map((item) => item.id)).toEqual([second.id, first.id])

    const byCustomer = invoiceService.getPaginated({ search: 'مریم' })
    expect(byCustomer.data?.total).toBe(1)
    expect(byCustomer.data?.items[0].id).toBe(second.id)

    const byPhone = invoiceService.getPaginated({ search: '09120000001' })
    expect(byPhone.data?.items.map((item) => item.id).sort()).toEqual(
      [voided.id, first.id].sort()
    )

    const byProduct = invoiceService.getPaginated({ search: 'نان' })
    expect(byProduct.data?.items.map((item) => item.id).sort()).toEqual(
      [voided.id, second.id].sort()
    )

    const byNumber = invoiceService.getPaginated({ search: second.invoiceNumber })
    expect(byNumber.data?.total).toBe(1)
    expect(byNumber.data?.items[0].id).toBe(second.id)

    const byDate = invoiceService.getPaginated({
      startDate: '2026-01-10',
      endDate: '2026-01-20'
    })
    expect(byDate.data?.items.map((item) => item.id).sort()).toEqual(
      [second.id, third.id].sort()
    )

    const onlyVoided = invoiceService.getPaginated({ status: 'voided' })
    expect(onlyVoided.data?.total).toBe(1)
    expect(onlyVoided.data?.items[0].id).toBe(voided.id)

    const onlyMisc = invoiceService.getPaginated({ saleType: 'miscellaneous' })
    expect(onlyMisc.data?.total).toBe(1)
    expect(onlyMisc.data?.items[0].id).toBe(third.id)

    const sortedByTotal = invoiceService.getPaginated({
      sortBy: 'total',
      sortOrder: 'asc'
    })
    expect(sortedByTotal.data?.items.map((item) => item.id)).toEqual([
      voided.id,
      second.id,
      first.id,
      third.id
    ])
  })
})

describe('InvoiceService details', () => {
  it('returns invoice items, payments, customer and user information', () => {
    const customerId = createCustomer('حسین کریمی', '09121112233')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1.5,
          unitPrice: 100000,
          discount: 5000
        }
      ],
      payments: [
        { amount: 60000, method: 'cash' },
        { amount: 85000, method: 'card', bankCardId }
      ]
    })

    const result = invoiceService.getDetails(created.id)
    expect(result.success).toBe(true)
    const detail = result.data!
    expect(detail.invoice.invoice_number).toBe(created.invoiceNumber)
    expect(detail.customer_name).toBe('حسین کریمی')
    expect(detail.customer_phone).toBe('09121112233')
    expect(detail.user_name).toBe('مدیر سیستم')
    expect(detail.items).toHaveLength(1)
    expect(detail.items[0].quantity).toBe(1.5)
    expect(detail.payments).toHaveLength(2)
    expect(detail.payments.find((payment) => payment.method === 'card')?.bank_card_name).toBe(
      'ملت'
    )

    expect(invoiceService.getDetails(999999).success).toBe(false)
  })
})

describe('InvoiceService update', () => {
  it('edits draft invoices and recalculates totals without changing stock', () => {
    const customerId = createCustomer('مشتری پیش‌نویس', '09120000010')
    const created = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: created.id,
      product_id: fishProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 1,
      unit_price: 100000,
      discount: 0,
      total: 100000
    })

    const result = invoiceService.update({
      invoice_id: created.id,
      customer_id: customerId,
      notes: 'اصلاح پیش‌نویس',
      sale_type: 'normal',
      items: [
        {
          product_id: fishProductId,
          quantity: 2.5,
          unit_price: 100000,
          discount: 10000
        },
        {
          product_id: breadProductId,
          quantity: 2,
          unit_price: 20000,
          discount: 0
        }
      ]
    })

    expect(result.success).toBe(true)
    const detail = result.data!
    expect(detail.invoice.customer_id).toBe(customerId)
    expect(detail.invoice.notes).toBe('اصلاح پیش‌نویس')
    expect(detail.invoice.subtotal).toBe(290000)
    expect(detail.invoice.discount).toBe(10000)
    expect(detail.invoice.total).toBe(280000)
    expect(detail.items).toHaveLength(2)
    expect(detail.items.find((item) => item.product_id === breadProductId)?.product_name).toBe(
      'نان'
    )
    expect(models.product!.getStock(fishProductId)).toBe(20)
    expect(models.product!.getStock(breadProductId)).toBe(50)
  })

  it('edits completed invoices, adjusts stock, payments and totals', () => {
    const customerId = createCustomer('مشتری فاکتور', '09120000011')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 2,
          unitPrice: 100000,
          discount: 10000
        }
      ],
      payments: [
        { amount: 100000, method: 'cash' },
        { amount: 90000, method: 'card', bankCardId }
      ]
    })
    expect(models.product!.getStock(fishProductId)).toBe(18)

    const result = invoiceService.update({
      invoice_id: created.id,
      customer_id: customerId,
      notes: 'ویرایش شده',
      items: [
        {
          product_id: fishProductId,
          quantity: 1.5,
          unit_price: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 150000, method: 'cash' }]
    })

    expect(result.success).toBe(true)
    const detail = result.data!
    expect(detail.invoice.subtotal).toBe(150000)
    expect(detail.invoice.discount).toBe(0)
    expect(detail.invoice.total).toBe(150000)
    expect(detail.invoice.notes).toBe('ویرایش شده')
    expect(detail.payments).toHaveLength(1)
    expect(detail.payments[0]).toMatchObject({
      amount: 150000,
      method: 'cash',
      is_credit: 0,
      payment_purpose: 'new_invoice'
    })
    expect(models.product!.getStock(fishProductId)).toBe(18.5)

    const movements = models.inventoryMovement!.findByProduct(fishProductId)
    expect(movements.some((movement) => movement.type === 'adjustment' && movement.quantity === 0.5)).toBe(
      true
    )
  })

  it('rejects completed invoice edits when payments do not match the new total', () => {
    const created = createCompletedInvoice({
      items: [
        {
          productId: breadProductId,
          productName: 'نان',
          quantity: 2,
          unitPrice: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 40000, method: 'cash' }]
    })
    expect(models.product!.getStock(breadProductId)).toBe(48)

    const result = invoiceService.update({
      invoice_id: created.id,
      items: [
        {
          product_id: breadProductId,
          quantity: 1,
          unit_price: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 40000, method: 'cash' }]
    })

    expect(result.success).toBe(false)
    expect(models.product!.getStock(breadProductId)).toBe(48)
    const detail = invoiceService.getDetails(created.id).data!
    expect(detail.invoice.total).toBe(40000)
    expect(detail.items[0].quantity).toBe(2)
  })

  it('rejects edits that require more stock than available', () => {
    const created = createCompletedInvoice({
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 100000, method: 'cash' }]
    })
    expect(models.product!.getStock(fishProductId)).toBe(19)

    const result = invoiceService.update({
      invoice_id: created.id,
      items: [
        {
          product_id: fishProductId,
          quantity: 25,
          unit_price: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 2500000, method: 'cash' }]
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('موجودی کافی نیست')
    expect(models.product!.getStock(fishProductId)).toBe(19)
  })

  it('updates customer credit when credit payments change on a completed invoice', () => {
    const customerId = createCustomer('مشتری نسیه', '09120000012')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [
        { amount: 40000, method: 'cash' },
        { amount: 60000, method: 'credit', isCredit: 1 }
      ]
    })
    expect(models.customer!.findById(customerId)?.credit).toBe(60000)
    expect(models.invoice!.findById(created.id)?.remaining_credit).toBe(60000)

    const result = invoiceService.update({
      invoice_id: created.id,
      customer_id: customerId,
      items: [
        {
          product_id: fishProductId,
          quantity: 1,
          unit_price: 120000,
          discount: 0
        }
      ],
      payments: [
        { amount: 40000, method: 'cash' },
        { amount: 80000, method: 'credit', is_credit: 1 }
      ]
    })

    expect(result.success).toBe(true)
    expect(result.data?.invoice.total).toBe(120000)
    expect(result.data?.invoice.remaining_credit).toBe(80000)
    expect(models.customer!.findById(customerId)?.credit).toBe(80000)
    const transactions = models.customerTransaction!.findByInvoice(created.id)
    expect(transactions.some((tx) => tx.type === 'manual_adjustment' && tx.amount === 20000)).toBe(
      true
    )
  })

  it('preserves settled credit allocations when editing remaining credit', () => {
    const customerId = createCustomer('مشتری تسویه‌شده', '09120000013')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 100000, method: 'credit', isCredit: 1 }]
    })

    const settlementPaymentId = models.payment!.create({
      invoice_id: null,
      customer_id: customerId,
      amount: 30000,
      method: 'card',
      bank_card_id: bankCardId,
      is_credit: 0,
      payment_purpose: 'credit_settlement'
    })
    models.invoiceCreditPayment!.create({
      invoice_id: created.id,
      payment_id: settlementPaymentId,
      amount: 30000
    })
    models.invoice!.updateCreditStatus(created.id, 30000)
    models.customer!.updateCredit(customerId, -30000)

    expect(models.customer!.findById(customerId)?.credit).toBe(70000)
    expect(models.invoice!.findById(created.id)?.remaining_credit).toBe(70000)

    const result = invoiceService.update({
      invoice_id: created.id,
      customer_id: customerId,
      items: [
        {
          product_id: fishProductId,
          quantity: 1,
          unit_price: 120000,
          discount: 0
        }
      ],
      payments: [
        { amount: 40000, method: 'cash' },
        { amount: 80000, method: 'credit', is_credit: 1 }
      ]
    })

    expect(result.success).toBe(true)
    expect(result.data?.invoice.paid_credit).toBe(30000)
    expect(result.data?.invoice.remaining_credit).toBe(50000)
    expect(models.customer!.findById(customerId)?.credit).toBe(50000)
    expect(models.invoiceCreditPayment!.findByInvoice(created.id)).toHaveLength(1)
    expect(models.payment!.findById(settlementPaymentId)?.amount).toBe(30000)
  })

  it('rejects editing voided invoices and mismatched credit validation', () => {
    const created = createCompletedInvoice({
      items: [
        {
          productId: breadProductId,
          productName: 'نان',
          quantity: 1,
          unitPrice: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 20000, method: 'cash' }]
    })
    models.invoice!.void(created.id, 'ابطال')

    const result = invoiceService.update({
      invoice_id: created.id,
      items: [
        {
          product_id: breadProductId,
          quantity: 1,
          unit_price: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 20000, method: 'cash' }]
    })
    expect(result.success).toBe(false)
  })
})

describe('InvoiceService delete', () => {
  it('deletes draft invoices without changing stock', () => {
    const created = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: created.id,
      product_id: fishProductId,
      product_name: 'ماهی قزل‌آلا',
      quantity: 2,
      unit_price: 100000,
      discount: 0,
      total: 200000
    })

    const result = invoiceService.delete(created.id)
    expect(result.success).toBe(true)
    expect(models.invoice!.findById(created.id)).toBeUndefined()
    expect(models.invoiceItem!.findByInvoice(created.id)).toHaveLength(0)
    expect(models.product!.getStock(fishProductId)).toBe(20)
  })

  it('deletes completed invoices and reverses stock, payments, checks and reports', () => {
    const customerId = createCustomer('مشتری حذف', '09120000030')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 2,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [
        { amount: 150000, method: 'cash' },
        {
          amount: 50000,
          method: 'check',
          check: {
            check_number: 'CHK-DEL-1',
            bank_name: 'ملی',
            registered_date: '2026-02-01',
            due_date: '2026-02-20'
          }
        }
      ]
    })
    expect(models.product!.getStock(fishProductId)).toBe(18)
    expect(models.check!.findByInvoice(created.id)).toHaveLength(1)
    expect(reportService.generateShiftReport({ shift_id: shiftId }).data?.sales_summary.net_sales).toBe(
      200000
    )

    const result = invoiceService.delete(created.id)
    expect(result.success).toBe(true)
    expect(invoiceService.getDetails(created.id).success).toBe(false)
    expect(models.invoiceItem!.findByInvoice(created.id)).toHaveLength(0)
    expect(models.payment!.findByInvoice(created.id)).toHaveLength(0)
    expect(models.check!.findByInvoice(created.id)).toHaveLength(0)
    expect(models.product!.getStock(fishProductId)).toBe(20)

    const movements = models.inventoryMovement!.findByProduct(fishProductId)
    expect(
      movements.some((movement) => movement.type === 'return' && movement.quantity === 2)
    ).toBe(true)
    const report = reportService.generateShiftReport({ shift_id: shiftId }).data!
    expect(report.sales_summary.net_sales).toBe(0)
    expect(report.payment_summary.total_received).toBe(0)
    expect(report.check_summary.total_check_sales).toBe(0)
    const logs = models.activityLog!.findByShift(shiftId)
    expect(logs.some((log) => log.action === 'DELETE_INVOICE')).toBe(true)
  })

  it('deletes credit invoices and reverses the customer credit balance', () => {
    const customerId = createCustomer('مشتری نسیه حذف', '09120000031')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [
        { amount: 40000, method: 'cash' },
        { amount: 60000, method: 'credit', isCredit: 1 }
      ]
    })
    expect(models.customer!.findById(customerId)?.credit).toBe(60000)

    const result = invoiceService.delete(created.id)
    expect(result.success).toBe(true)
    expect(models.customer!.findById(customerId)?.credit).toBe(0)
    expect(models.customerTransaction!.findByInvoice(created.id)).toHaveLength(0)
    expect(
      models
        .customerTransaction!.findAll()
        .some((tx) => tx.type === 'manual_adjustment' && tx.amount === -60000)
    ).toBe(true)
    expect(models.product!.getStock(fishProductId)).toBe(20)
  })

  it('blocks deleting invoices with settled credit or cleared checks', () => {
    const customerId = createCustomer('مشتری محدودیت حذف', '09120000032')
    const creditInvoice = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [{ amount: 100000, method: 'credit', isCredit: 1 }]
    })
    const settlementPaymentId = models.payment!.create({
      invoice_id: null,
      customer_id: customerId,
      amount: 30000,
      method: 'card',
      bank_card_id: bankCardId,
      is_credit: 0,
      payment_purpose: 'credit_settlement'
    })
    models.invoiceCreditPayment!.create({
      invoice_id: creditInvoice.id,
      payment_id: settlementPaymentId,
      amount: 30000
    })
    models.invoice!.updateCreditStatus(creditInvoice.id, 30000)
    models.customer!.updateCredit(customerId, -30000)

    const creditDelete = invoiceService.delete(creditInvoice.id)
    expect(creditDelete.success).toBe(false)
    expect(creditDelete.error).toContain('تسویه نسیه')
    expect(models.invoice!.findById(creditInvoice.id)).toBeDefined()
    expect(models.product!.getStock(fishProductId)).toBe(19)

    const checkInvoice = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: breadProductId,
          productName: 'نان',
          quantity: 2,
          unitPrice: 20000,
          discount: 0
        }
      ],
      payments: [
        {
          amount: 40000,
          method: 'check',
          check: {
            check_number: 'CHK-DEL-2',
            registered_date: '2026-02-01',
            due_date: '2026-02-20'
          }
        }
      ]
    })
    const check = models.check!.findByInvoice(checkInvoice.id)[0]
    models.check!.updateById(check.id!, {
      status: 'cleared',
      cleared_at: new Date().toISOString(),
      cleared_shift_id: shiftId
    })

    const checkDelete = invoiceService.delete(checkInvoice.id)
    expect(checkDelete.success).toBe(false)
    expect(checkDelete.error).toContain('چک وصول‌شده')
    expect(models.invoice!.findById(checkInvoice.id)).toBeDefined()
    expect(models.check!.findByInvoice(checkInvoice.id)).toHaveLength(1)
    expect(models.product!.getStock(breadProductId)).toBe(48)
  })

  it('deletes tips linked to an invoice and updates the shift report', () => {
    const created = createCompletedInvoice({
      items: [
        {
          productId: breadProductId,
          productName: 'نان',
          quantity: 2,
          unitPrice: 20000,
          discount: 0
        }
      ],
      payments: [{ amount: 40000, method: 'cash' }],
      tips: [
        {
          employee_name: 'علی',
          amount: 20000,
          method: 'cash',
          pay_immediately: false
        },
        {
          employee_name: 'سارا',
          amount: 5000,
          method: 'cash',
          pay_immediately: true
        }
      ]
    })
    expect(models.tip!.findAll()).toHaveLength(2)
    expect(models.tip!.findAllPayouts()).toHaveLength(1)
    const before = reportService.generateShiftReport({ shift_id: shiftId }).data!
    expect(before.scale_breakdown.additions.tips_collected).toBe(25000)
    expect(before.scale_breakdown.deductions.tips_paid).toBe(5000)

    const result = invoiceService.delete(created.id)
    expect(result.success).toBe(true)
    expect(models.tip!.findAll()).toHaveLength(0)
    expect(models.tip!.findAllPayouts()).toHaveLength(0)
    expect(models.tip!.getOutstandingTotal()).toBe(0)
    const after = reportService.generateShiftReport({ shift_id: shiftId }).data!
    expect(after.scale_breakdown.additions.tips_collected).toBe(0)
    expect(after.scale_breakdown.deductions.tips_paid).toBe(0)
    expect(after.tip_summary.collected_total).toBe(0)
  })

  it('generates a unique invoice number after deleting a middle invoice', () => {
    const first = models.invoice!.create({ shift_id: shiftId, user_id: userId })
    const second = models.invoice!.create({ shift_id: shiftId, user_id: userId })
    const third = models.invoice!.create({ shift_id: shiftId, user_id: userId })

    expect(invoiceService.delete(second.id).success).toBe(true)
    const fourth = models.invoice!.create({ shift_id: shiftId, user_id: userId })
    expect(fourth.id).not.toBe(third.id)
    expect(fourth.invoice_number).not.toBe(first.invoice_number)
    expect(fourth.invoice_number).not.toBe(third.invoice_number)
  })
})

describe('InvoiceService check payments', () => {
  it('creates a check record for check payments and returns it in invoice details', () => {
    const customerId = createCustomer('مشتری چکی', '09120000020')
    const created = createCompletedInvoice({
      customerId,
      items: [
        {
          productId: fishProductId,
          productName: 'ماهی قزل‌آلا',
          quantity: 1,
          unitPrice: 100000,
          discount: 0
        }
      ],
      payments: [
        {
          amount: 40000,
          method: 'cash'
        },
        {
          amount: 60000,
          method: 'check',
          check: {
            check_number: 'CHK-1001',
            bank_name: 'ملی',
            registered_date: '2026-02-01',
            due_date: '2026-02-20',
            notes: 'چک مشتری'
          }
        }
      ]
    })

    const check = models.check!.findByInvoice(created.id)
    expect(check).toHaveLength(1)
    expect(check[0]).toMatchObject({
      customer_id: customerId,
      invoice_id: created.id,
      check_number: 'CHK-1001',
      bank_name: 'ملی',
      amount: 60000,
      registered_date: '2026-02-01',
      due_date: '2026-02-20',
      status: 'pending'
    })
    expect(check[0].payment_id).toBeTruthy()

    const detail = invoiceService.getDetails(created.id).data!
    const checkPayment = detail.payments.find((payment) => payment.method === 'check')
    expect(checkPayment?.check).toMatchObject({
      check_number: 'CHK-1001',
      amount: 60000,
      status: 'pending'
    })
  })

  it('requires a check customer and valid check details', () => {
    const created = models.invoice!.create({
      shift_id: shiftId,
      user_id: userId
    })
    models.invoiceItem!.create({
      invoice_id: created.id,
      product_id: breadProductId,
      product_name: 'نان',
      quantity: 1,
      unit_price: 20000,
      discount: 0,
      total: 20000
    })

    const noCustomer = invoiceService.complete({
      invoice_id: created.id,
      totals: { subtotal: 20000, discount: 0, total: 20000 },
      payments: [
        {
          invoice_id: created.id,
          customer_id: null,
          amount: 20000,
          method: 'check',
          is_credit: 0,
          payment_purpose: 'new_invoice',
          check: {
            check_number: 'CHK-2001',
            registered_date: '2026-02-01',
            due_date: '2026-02-10'
          }
        }
      ]
    })
    expect(noCustomer.success).toBe(false)
    expect(noCustomer.error).toContain('مشتری')

    const customerId = createCustomer('مشتری چکی دوم', '09120000021')
    const invalidDate = invoiceService.complete({
      invoice_id: created.id,
      totals: { subtotal: 20000, discount: 0, total: 20000 },
      payments: [
        {
          invoice_id: created.id,
          customer_id: customerId,
          amount: 20000,
          method: 'check',
          is_credit: 0,
          payment_purpose: 'new_invoice',
          check: {
            check_number: 'CHK-2002',
            registered_date: '2026-02-10',
            due_date: '2026-02-01'
          }
        }
      ]
    })
    expect(invalidDate.success).toBe(false)
    expect(invalidDate.error).toContain('سررسید')
    expect(models.check!.findByInvoice(created.id)).toHaveLength(0)
  })
})

describe('CustomerService pagination', () => {
  it('paginates active customers and filters by search term', () => {
    for (let i = 1; i <= 5; i++) {
      createCustomer(`مشتری ${i}`, `0912000010${i}`, `آدرس ${i}`)
    }
    const inactiveId = createCustomer('مشتری غیرفعال', '09129999999')
    models.customer!.deactivate(inactiveId)

    const firstPage = customerService.getPaginated({ page: 1, pageSize: 2 })
    expect(firstPage.success).toBe(true)
    expect(firstPage.data?.total).toBe(5)
    expect(firstPage.data?.totalPages).toBe(3)
    expect(firstPage.data?.items).toHaveLength(2)
    expect(firstPage.data?.items[0].name).toBe('مشتری 1')

    const lastPage = customerService.getPaginated({ page: 3, pageSize: 2 })
    expect(lastPage.data?.items).toHaveLength(1)
    expect(lastPage.data?.items[0].name).toBe('مشتری 5')

    const byName = customerService.getPaginated({ search: 'مشتری 4' })
    expect(byName.data?.total).toBe(1)
    expect(byName.data?.items[0].phone).toBe('09120000104')

    const byPhone = customerService.getPaginated({ search: '09120000103' })
    expect(byPhone.data?.total).toBe(1)

    const inactiveSearch = customerService.getPaginated({ search: 'غیرفعال' })
    expect(inactiveSearch.data?.total).toBe(0)
  })
})
