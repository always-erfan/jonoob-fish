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
import { checkService } from '../check.service'

let userId: number
let customerId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-check-test-'))
  initDatabase()
  seedDefaultData()
  userId = models.user!.findByUsername('admin')!.id!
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
  customerId = models.customer!.create({
    name: 'مشتری چک',
    phone: '09123333333',
    credit: 0,
    active: 1
  })
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

function openShift(): number {
  return models.shift!.openShift({
    user_id: userId,
    type: 'morning',
    opening_cash: 0
  })
}

describe('CheckService', () => {
  it('validates and creates checks with Jalali-compatible ISO dates', () => {
    const invalid = checkService.create({
      customer_id: customerId,
      check_number: 'CHK-1',
      amount: 50000,
      registered_date: '2026-02-10',
      due_date: '2026-02-01'
    })
    expect(invalid.success).toBe(false)
    expect(invalid.error).toContain('سررسید')

    const missingNumber = checkService.create({
      customer_id: customerId,
      check_number: '  ',
      amount: 50000,
      registered_date: '2026-02-01',
      due_date: '2026-02-10'
    })
    expect(missingNumber.success).toBe(false)

    const created = checkService.create({
      customer_id: customerId,
      check_number: ' CHK-100 ',
      bank_name: 'ملی',
      amount: 50000,
      registered_date: '2026-02-01',
      due_date: '2026-02-10'
    })
    expect(created.success).toBe(true)

    const check = checkService.getById(created.data!.id).data!
    expect(check).toMatchObject({
      check_number: 'CHK-100',
      bank_name: 'ملی',
      amount: 50000,
      registered_date: '2026-02-01',
      due_date: '2026-02-10',
      status: 'pending',
      customer_name: 'مشتری چک'
    })
  })

  it('paginates, searches and filters checks and returns summary totals', () => {
    checkService.create({
      customer_id: customerId,
      check_number: 'ALPHA-1',
      bank_name: 'ملت',
      amount: 10000,
      registered_date: '2026-01-01',
      due_date: '2026-01-10'
    })
    const second = checkService.create({
      customer_id: customerId,
      check_number: 'BETA-2',
      bank_name: 'ملی',
      amount: 20000,
      registered_date: '2026-01-05',
      due_date: '2026-01-20'
    })
    const third = checkService.create({
      customer_id: customerId,
      check_number: 'GAMMA-3',
      bank_name: 'صادرات',
      amount: 30000,
      registered_date: '2026-01-08',
      due_date: '2026-02-01'
    })
    openShift()
    checkService.markCleared(second.data!.id)
    checkService.markBounced(third.data!.id)

    const page = checkService.list({ page: 1, pageSize: 2 }).data!
    expect(page.total).toBe(3)
    expect(page.totalPages).toBe(2)
    expect(page.items).toHaveLength(2)

    const search = checkService.list({ search: 'BETA' }).data!
    expect(search.total).toBe(1)
    expect(search.items[0].check_number).toBe('BETA-2')

    const byDate = checkService.list({
      startDate: '2026-01-02',
      endDate: '2026-01-07'
    }).data!
    expect(byDate.total).toBe(1)
    expect(byDate.items[0].check_number).toBe('BETA-2')

    const cleared = checkService.list({ status: 'cleared' }).data!
    expect(cleared.total).toBe(1)

    expect(checkService.getSummary().data).toEqual({
      total: 3,
      pending_count: 1,
      pending_total: 10000,
      cleared_count: 1,
      cleared_total: 20000,
      bounced_count: 1,
      bounced_total: 30000
    })
  })

  it('handles clearing, bounce, status reset and update restrictions', () => {
    const created = checkService.create({
      customer_id: customerId,
      check_number: 'CHK-300',
      amount: 40000,
      registered_date: '2026-02-01',
      due_date: '2026-02-10'
    })
    const checkId = created.data!.id

    expect(checkService.markCleared(checkId).success).toBe(false)

    const shiftId = openShift()
    const updated = checkService.update(checkId, {
      check_number: 'CHK-301',
      amount: 45000,
      due_date: '2026-02-12'
    })
    expect(updated.success).toBe(true)
    expect(updated.data).toMatchObject({
      check_number: 'CHK-301',
      amount: 45000,
      due_date: '2026-02-12'
    })

    const cleared = checkService.markCleared(checkId, shiftId)
    expect(cleared.success).toBe(true)
    expect(cleared.data?.status).toBe('cleared')
    expect(cleared.data?.cleared_at).toBeTruthy()
    expect(cleared.data?.cleared_shift_id).toBe(shiftId)

    expect(checkService.update(checkId, { amount: 1 }).success).toBe(false)
    expect(checkService.delete(checkId).success).toBe(false)
    expect(checkService.markBounced(checkId).success).toBe(false)

    const resetBounced = checkService.create({
      customer_id: customerId,
      check_number: 'CHK-400',
      amount: 30000,
      registered_date: '2026-02-01',
      due_date: '2026-02-10'
    }).data!.id
    expect(checkService.markBounced(resetBounced, 'موجودی کافی نبود').success).toBe(true)
    expect(checkService.getById(resetBounced).data?.status).toBe('bounced')
    expect(checkService.markPending(resetBounced).success).toBe(true)
    expect(checkService.getById(resetBounced).data?.status).toBe('pending')
  })
})
