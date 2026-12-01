import { BaseModel } from '../BaseModel'
import type { Invoice, CreateInvoiceInput, CompleteInvoiceInput } from '../../../shared/types'

export class InvoiceModel extends BaseModel {
  get tableName(): string {
    return 'invoices'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT NOT NULL UNIQUE,
        shift_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        customer_id INTEGER,
        subtotal REAL DEFAULT 0,
        discount REAL DEFAULT 0,
        total REAL DEFAULT 0,
        paid_credit REAL DEFAULT 0,
        remaining_credit REAL DEFAULT 0,
        sale_type TEXT DEFAULT 'normal',
        status TEXT DEFAULT 'draft',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shift_id) REFERENCES shifts(id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_shift ON invoices(shift_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_sale_type ON invoices(sale_type)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoices_remaining_credit ON invoices(remaining_credit)
    `)

    const columns = this._rawQuery<{ name: string }>(`PRAGMA table_info(invoices)`)
    const columnNames = columns.map(c => c.name)

    if (!columnNames.includes('paid_credit')) {
      this.db.exec(`ALTER TABLE invoices ADD COLUMN paid_credit REAL DEFAULT 0`)
    }
    if (!columnNames.includes('remaining_credit')) {
      this.db.exec(`ALTER TABLE invoices ADD COLUMN remaining_credit REAL DEFAULT 0`)
    }
    if (!columnNames.includes('sale_type')) {
      this.db.exec(`ALTER TABLE invoices ADD COLUMN sale_type TEXT DEFAULT 'normal'`)
    }
  }
  findAll(): Invoice[] {
    return this._rawQuery<Invoice>(`
      SELECT * FROM invoices ORDER BY created_at DESC
    `)
  }

  findById(id: number): Invoice | undefined {
    return this._rawQueryOne<Invoice>(
      `SELECT * FROM invoices WHERE id = ?`,
      [id]
    )
  }

  findByNumber(invoiceNumber: string): Invoice | undefined {
    return this._rawQueryOne<Invoice>(
      `SELECT * FROM invoices WHERE invoice_number = ?`,
      [invoiceNumber]
    )
  }

  findByShift(shiftId: number): Invoice[] {
    return this._rawQuery<Invoice>(
      `SELECT * FROM invoices WHERE shift_id = ? ORDER BY created_at`,
      [shiftId]
    )
  }

  findCompletedByShift(shiftId: number): Invoice[] {
    return this._rawQuery<Invoice>(
      `SELECT * FROM invoices WHERE shift_id = ? AND status = 'completed' ORDER BY created_at`,
      [shiftId]
    )
  }

  findVoidedByShift(shiftId: number): Invoice[] {
    return this._rawQuery<Invoice>(
      `SELECT * FROM invoices WHERE shift_id = ? AND status = 'voided' ORDER BY created_at`,
      [shiftId]
    )
  }

  findCreditInvoicesByShift(shiftId: number): Invoice[] {
    return this._rawQuery<Invoice>(
      `
      SELECT * FROM invoices
      WHERE shift_id = ?
        AND status = 'completed'
        AND remaining_credit > 0
      ORDER BY created_at
      `,
      [shiftId]
    )
  }

  search(query: string): Invoice[] {
    return this._rawQuery<Invoice>(
      `
      SELECT * FROM invoices
      WHERE invoice_number LIKE ? OR notes LIKE ?
      ORDER BY created_at DESC
      LIMIT 50
      `,
      [`%${query}%`, `%${query}%`]
    )
  }

  getNextInvoiceNumber(): string {
    const year = new Date().getFullYear()
    const result = this._rawQueryOne<{ count: number }>(
      `SELECT COUNT(*) as count FROM invoices WHERE invoice_number LIKE ?`,
      [`INV-${year}-%`]
    )

    const count = (result?.count ?? 0) + 1
    return `INV-${year}-${String(count).padStart(6, '0')}`
  }

  create(data: CreateInvoiceInput): { id: number; invoice_number: string } {
    const invoice_number = this.getNextInvoiceNumber()
    const id = this._insert({
      ...data,
      invoice_number,
      subtotal: 0,
      discount: 0,
      total: 0,
      paid_credit: 0,
      remaining_credit: 0,
      sale_type: 'normal',
      status: 'draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    return { id, invoice_number }
  }

  complete(invoiceId: number, totals: CompleteInvoiceInput): void {
    this._update(invoiceId, {
      ...totals,
      status: 'completed',
      updated_at: new Date().toISOString()
    })
  }

  updateCreditStatus(invoiceId: number, paidCredit: number): void {
    const invoice = this.findById(invoiceId)
    if (!invoice) return

    const remaining = Math.max(0, invoice.total - paidCredit)
    this._update(invoiceId, {
      paid_credit: paidCredit,
      remaining_credit: remaining,
      updated_at: new Date().toISOString()
    })
  }

  void(invoiceId: number, reason?: string): void {
    this._update(invoiceId, {
      status: 'voided',
      notes: reason ?? '',
      updated_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: Partial<Invoice>): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
  }

  getShiftTotals(shiftId: number): {
    total_invoices: number
    total_subtotal: number
    total_discount: number
    total_sales: number
  } {
    const result = this._rawQueryOne<{
      count: number
      subtotal: number
      discount: number
      total: number
    }>(
      `
      SELECT
        COUNT(*) as count,
        COALESCE(SUM(subtotal), 0) as subtotal,
        COALESCE(SUM(discount), 0) as discount,
        COALESCE(SUM(total), 0) as total
      FROM invoices
      WHERE shift_id = ? AND status = 'completed'
      `,
      [shiftId]
    )

    return {
      total_invoices: result?.count ?? 0,
      total_subtotal: result?.subtotal ?? 0,
      total_discount: result?.discount ?? 0,
      total_sales: result?.total ?? 0
    }
  }

  findCreditInvoicesByCustomer(customerId: number): Invoice[] {
    return this._rawQuery<Invoice>(
      `
    SELECT * FROM invoices
    WHERE customer_id = ?
      AND status = 'completed'
      AND remaining_credit > 0
    ORDER BY created_at ASC
    `,
      [customerId]
    )
  }

  getMiscellaneousSalesByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(
      `
    SELECT COALESCE(SUM(total), 0) as total
    FROM invoices
    WHERE shift_id = ?
      AND status = 'completed'
      AND sale_type = 'miscellaneous'
    `,
      [shiftId]
    )
    return result?.total ?? 0
  }

  getNonPrintedSalesByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(
      `
    SELECT COALESCE(SUM(total), 0) as total
    FROM invoices
    WHERE shift_id = ?
      AND status = 'completed'
      AND sale_type = 'non_printed'
    `,
      [shiftId]
    )
    return result?.total ?? 0
  }

  getSalesSummaryByShift(shiftId: number): {
    normal: number
    miscellaneous: number
    non_printed: number
    total: number
  } {
    const result = this._rawQueryOne<{
      normal: number
      miscellaneous: number
      non_printed: number
    }>(`
    SELECT
      COALESCE(SUM(CASE WHEN sale_type = 'normal' THEN total ELSE 0 END), 0) as normal,
      COALESCE(SUM(CASE WHEN sale_type = 'miscellaneous' THEN total ELSE 0 END), 0) as miscellaneous,
      COALESCE(SUM(CASE WHEN sale_type = 'non_printed' THEN total ELSE 0 END), 0) as non_printed
    FROM invoices
    WHERE shift_id = ? AND status = 'completed'
  `, [shiftId])

    const normal = result?.normal ?? 0
    const miscellaneous = result?.miscellaneous ?? 0
    const non_printed = result?.non_printed ?? 0

    return {
      normal,
      miscellaneous,
      non_printed,
      total: normal + miscellaneous + non_printed
    }
  }
}
