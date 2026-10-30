import { BaseModel } from '../BaseModel'
import type { Payment, CreatePaymentInput } from '../../../shared/types'

export class PaymentModel extends BaseModel {
  get tableName(): string {
    return 'payments'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        customer_id INTEGER,
        amount REAL NOT NULL DEFAULT 0,
        method TEXT NOT NULL DEFAULT 'cash',
        bank_card_id INTEGER,
        trace_number TEXT,
        card_number_masked TEXT,
        is_credit INTEGER DEFAULT 0,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (bank_card_id) REFERENCES bank_cards(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(method)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_payments_bank_card ON payments(bank_card_id)
    `)
  }

  findAll(): Payment[] {
    return this._rawQuery<Payment>(`
      SELECT * FROM payments ORDER BY created_at DESC
    `)
  }

  findById(id: number): Payment | undefined {
    return this._rawQueryOne<Payment>(
      `
      SELECT * FROM payments WHERE id = ?
    `,
      [id]
    )
  }

  findByInvoice(invoiceId: number): Payment[] {
    return this._rawQuery<Payment>(
      `
      SELECT * FROM payments WHERE invoice_id = ? ORDER BY created_at
    `,
      [invoiceId]
    )
  }

  findByCustomer(customerId: number): Payment[] {
    return this._rawQuery<Payment>(
      `
      SELECT * FROM payments WHERE customer_id = ? ORDER BY created_at DESC
    `,
      [customerId]
    )
  }

  findByBankCard(bankCardId: number): Payment[] {
    return this._rawQuery<Payment>(
      `
      SELECT * FROM payments WHERE bank_card_id = ? ORDER BY created_at DESC
    `,
      [bankCardId]
    )
  }

  create(data: CreatePaymentInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: Partial<Payment>): void {
    this._update(id, data)
  }

  deleteById(id: number): void {
    this._delete(id)
  }

  deleteByInvoice(invoiceId: number): void {
    this._rawExecute(
      `
      DELETE FROM payments WHERE invoice_id = ?
    `,
      [invoiceId]
    )
  }

  getTotalByMethod(method: string, startDate?: string, endDate?: string): number {
    let sql = `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE method = ?
    `
    const params: any[] = [method]

    if (startDate && endDate) {
      sql += ` AND DATE(created_at) BETWEEN ? AND ?`
      params.push(startDate, endDate)
    }

    const result = this._rawQueryOne<{ total: number }>(sql, params)
    return result?.total ?? 0
  }

  getTotalByBankCard(bankCardId: number, startDate?: string, endDate?: string): number {
    let sql = `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE bank_card_id = ?
    `
    const params: any[] = [bankCardId]

    if (startDate && endDate) {
      sql += ` AND DATE(created_at) BETWEEN ? AND ?`
      params.push(startDate, endDate)
    }

    const result = this._rawQueryOne<{ total: number }>(sql, params)
    return result?.total ?? 0
  }
  getCashTotalByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(`
      SELECT COALESCE(SUM(p.amount), 0) as total
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ?
        AND i.status = 'completed'
        AND p.method = 'cash'
    `, [shiftId])
    return result?.total ?? 0
  }

  getCardTotalByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(`
      SELECT COALESCE(SUM(p.amount), 0) as total
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ?
        AND i.status = 'completed'
        AND p.method = 'card'
    `, [shiftId])
    return result?.total ?? 0
  }

  getCreditTotalByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(`
      SELECT COALESCE(SUM(p.amount), 0) as total
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ?
        AND i.status = 'completed'
        AND (p.method = 'credit' OR p.is_credit = 1)
    `, [shiftId])
    return result?.total ?? 0
  }

  getAllTotalsByShift(shiftId: number): {
    cash: number
    card: number
    credit: number
    transfer: number
    total: number
  } {
    const result = this._rawQueryOne<{
      cash: number
      card: number
      credit: number
      transfer: number
    }>(`
      SELECT
        COALESCE(SUM(CASE WHEN p.method = 'cash' THEN p.amount ELSE 0 END), 0) as cash,
        COALESCE(SUM(CASE WHEN p.method = 'card' THEN p.amount ELSE 0 END), 0) as card,
        COALESCE(SUM(CASE WHEN p.method = 'credit' OR p.is_credit = 1 THEN p.amount ELSE 0 END), 0) as credit,
        COALESCE(SUM(CASE WHEN p.method = 'transfer' THEN p.amount ELSE 0 END), 0) as transfer
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ? AND i.status = 'completed'
    `, [shiftId])

    const cash = result?.cash ?? 0
    const card = result?.card ?? 0
    const credit = result?.credit ?? 0
    const transfer = result?.transfer ?? 0

    return {
      cash,
      card,
      credit,
      transfer,
      total: cash + card + credit + transfer
    }
  }
}
