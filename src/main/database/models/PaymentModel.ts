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
        invoice_id INTEGER,
        customer_id INTEGER,
        amount REAL NOT NULL DEFAULT 0,
        method TEXT NOT NULL DEFAULT 'cash',
        bank_card_id INTEGER,
        trace_number TEXT,
        card_number_masked TEXT,
        is_credit INTEGER DEFAULT 0,
        payment_purpose TEXT DEFAULT 'new_invoice',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (bank_card_id) REFERENCES bank_cards(id)
      )
    `)

    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(method)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_bank_card ON payments(bank_card_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_purpose ON payments(payment_purpose)`)

    // Migration: add payment_purpose if not exists
    const columns = this._rawQuery<{ name: string; notnull: number; dflt_value: string | null }>(
      `PRAGMA table_info(payments)`
    )

    const hasPaymentPurpose = columns.find(c => c.name === 'payment_purpose')
    if (!hasPaymentPurpose) {
      this.db.exec(`ALTER TABLE payments ADD COLUMN payment_purpose TEXT DEFAULT 'new_invoice'`)
    }

    // Migration: make invoice_id nullable if it's NOT NULL
    const invoiceIdCol = columns.find(c => c.name === 'invoice_id')
    if (invoiceIdCol && invoiceIdCol.notnull === 1) {
      console.log('⚠️ Migrating payments table to make invoice_id nullable...')

      try {
        const migrate = this.db.transaction(() => {
          // Create new table with nullable invoice_id
          this.db.exec(`
            CREATE TABLE payments_new (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              invoice_id INTEGER,
              customer_id INTEGER,
              amount REAL NOT NULL DEFAULT 0,
              method TEXT NOT NULL DEFAULT 'cash',
              bank_card_id INTEGER,
              trace_number TEXT,
              card_number_masked TEXT,
              is_credit INTEGER DEFAULT 0,
              payment_purpose TEXT DEFAULT 'new_invoice',
              notes TEXT,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
              FOREIGN KEY (customer_id) REFERENCES customers(id),
              FOREIGN KEY (bank_card_id) REFERENCES bank_cards(id)
            )
          `)

          // Copy all data
          this.db.exec(`
            INSERT INTO payments_new 
            SELECT id, invoice_id, customer_id, amount, method, bank_card_id, 
                   trace_number, card_number_masked, is_credit, 
                   COALESCE(payment_purpose, 'new_invoice'), notes, created_at
            FROM payments
          `)

          // Drop old table
          this.db.exec(`DROP TABLE payments`)

          // Rename new table
          this.db.exec(`ALTER TABLE payments_new RENAME TO payments`)

          // Recreate indexes
          this.db.exec(`CREATE INDEX idx_payments_invoice ON payments(invoice_id)`)
          this.db.exec(`CREATE INDEX idx_payments_customer ON payments(customer_id)`)
          this.db.exec(`CREATE INDEX idx_payments_method ON payments(method)`)
          this.db.exec(`CREATE INDEX idx_payments_bank_card ON payments(bank_card_id)`)
          this.db.exec(`CREATE INDEX idx_payments_purpose ON payments(payment_purpose)`)
        })

        migrate()
        console.log('✅ Migration complete: invoice_id is now nullable')
      } catch (error) {
        console.error('❌ Migration failed:', error)
        throw error
      }
    }
  }


  findAll(): Payment[] {
    return this._rawQuery<Payment>(`SELECT * FROM payments ORDER BY created_at DESC`)
  }

  findById(id: number): Payment | undefined {
    return this._rawQueryOne<Payment>(`SELECT * FROM payments WHERE id = ?`, [id])
  }

  findByInvoice(invoiceId: number): Payment[] {
    return this._rawQuery<Payment>(
      `SELECT * FROM payments WHERE invoice_id = ? ORDER BY created_at`,
      [invoiceId]
    )
  }

  findByCustomer(customerId: number): Payment[] {
    return this._rawQuery<Payment>(
      `SELECT * FROM payments WHERE customer_id = ? ORDER BY created_at DESC`,
      [customerId]
    )
  }

  findByBankCard(bankCardId: number): Payment[] {
    return this._rawQuery<Payment>(
      `SELECT * FROM payments WHERE bank_card_id = ? ORDER BY created_at DESC`,
      [bankCardId]
    )
  }

  findSettlementsByShift(shiftId: number): Payment[] {
    const shift = this._rawQueryOne<{ start_time: string; end_time: string | null }>(
      `SELECT start_time, end_time FROM shifts WHERE id = ?`,
      [shiftId]
    )

    if (!shift) return []

    const endTime = shift.end_time ?? new Date().toISOString()

    return this._rawQuery<Payment>(
      `
    SELECT p.* FROM payments p
    WHERE p.payment_purpose = 'credit_settlement'
      AND p.method != 'check'
      AND p.created_at >= ?
      AND p.created_at <= ?
    ORDER BY p.created_at ASC
    `,
      [shift.start_time, endTime]
    )
  }

  getSettlementTotalByShift(shiftId: number): number {
    const shift = this._rawQueryOne<{ start_time: string; end_time: string | null }>(
      `SELECT start_time, end_time FROM shifts WHERE id = ?`,
      [shiftId]
    )

    if (!shift) return 0

    const endTime = shift.end_time ?? new Date().toISOString()

    const result = this._rawQueryOne<{ total: number }>(
      `
    SELECT COALESCE(SUM(p.amount), 0) as total
    FROM payments p
    WHERE p.payment_purpose = 'credit_settlement'
      AND p.method != 'check'
      AND p.created_at >= ?
      AND p.created_at <= ?
    `,
      [shift.start_time, endTime]
    )
    return result?.total ?? 0
  }

  create(data: CreatePaymentInput): number {
    const { check: _check, ...payment } = data
    void _check
    return this._insert({
      ...payment,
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
    this._rawExecute(`DELETE FROM payments WHERE invoice_id = ?`, [invoiceId])
  }

  getTotalByMethod(method: string, startDate?: string, endDate?: string): number {
    let sql = `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE method = ?`
    const params: any[] = [method]

    if (startDate && endDate) {
      sql += ` AND DATE(created_at) BETWEEN ? AND ?`
      params.push(startDate, endDate)
    }

    const result = this._rawQueryOne<{ total: number }>(sql, params)
    return result?.total ?? 0
  }

  getTotalByBankCard(bankCardId: number, startDate?: string, endDate?: string): number {
    let sql = `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE bank_card_id = ?`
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
    settlement: number
    total: number
  } {
    const result = this._rawQueryOne<{
      cash: number
      card: number
      credit: number
      transfer: number
      settlement: number
    }>(`
      SELECT
        COALESCE(SUM(CASE WHEN p.method = 'cash' AND p.payment_purpose = 'new_invoice' THEN p.amount ELSE 0 END), 0) as cash,
        COALESCE(SUM(CASE WHEN p.method = 'card' AND p.payment_purpose = 'new_invoice' THEN p.amount ELSE 0 END), 0) as card,
        COALESCE(SUM(CASE WHEN (p.method = 'credit' OR p.is_credit = 1) AND p.payment_purpose = 'new_invoice' THEN p.amount ELSE 0 END), 0) as credit,
        COALESCE(SUM(CASE WHEN p.method = 'transfer' AND p.payment_purpose = 'new_invoice' THEN p.amount ELSE 0 END), 0) as transfer,
        COALESCE(SUM(CASE WHEN p.payment_purpose = 'credit_settlement' THEN p.amount ELSE 0 END), 0) as settlement
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ? AND i.status = 'completed'
    `, [shiftId])

    const cash = result?.cash ?? 0
    const card = result?.card ?? 0
    const credit = result?.credit ?? 0
    const transfer = result?.transfer ?? 0
    const settlement = result?.settlement ?? 0

    return {
      cash,
      card,
      credit,
      transfer,
      settlement,
      total: cash + card + credit + transfer + settlement
    }
  }
}