import { BaseModel } from '../BaseModel'
import type {
  Check,
  CheckListParams,
  CheckSortField,
  CheckStatus,
  CheckSummary,
  CreateCheckInput
} from '../../../shared/types'

export class CheckModel extends BaseModel {
  get tableName(): string {
    return 'checks'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS checks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        invoice_id INTEGER,
        payment_id INTEGER,
        check_number TEXT NOT NULL,
        bank_name TEXT,
        amount REAL NOT NULL DEFAULT 0,
        registered_date TEXT NOT NULL,
        due_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        cleared_at DATETIME,
        cleared_shift_id INTEGER,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL,
        FOREIGN KEY (cleared_shift_id) REFERENCES shifts(id) ON DELETE SET NULL
      )
    `)

    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_customer ON checks(customer_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_invoice ON checks(invoice_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_payment ON checks(payment_id)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_status ON checks(status)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_due_date ON checks(due_date)`)
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_checks_cleared_shift ON checks(cleared_shift_id)`)
  }

  findAll(): Check[] {
    return this._rawQuery<Check>(`
      SELECT ch.*, c.name AS customer_name, c.phone AS customer_phone, i.invoice_number AS invoice_number
      FROM checks ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      LEFT JOIN invoices i ON ch.invoice_id = i.id
      ORDER BY ch.created_at DESC, ch.id DESC
    `)
  }

  findById(id: number): Check | undefined {
    return this._rawQueryOne<Check>(
      `
      SELECT ch.*, c.name AS customer_name, c.phone AS customer_phone, i.invoice_number AS invoice_number
      FROM checks ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      LEFT JOIN invoices i ON ch.invoice_id = i.id
      WHERE ch.id = ?
      `,
      [id]
    )
  }

  findByInvoice(invoiceId: number): Check[] {
    return this._rawQuery<Check>(
      `SELECT * FROM checks WHERE invoice_id = ? ORDER BY id ASC`,
      [invoiceId]
    )
  }

  findByPayment(paymentId: number): Check | undefined {
    return this._rawQueryOne<Check>(`SELECT * FROM checks WHERE payment_id = ?`, [paymentId])
  }

  findClearedByShift(shiftId: number): Check[] {
    return this._rawQuery<Check>(
      `
      SELECT ch.*, c.name AS customer_name, c.phone AS customer_phone, i.invoice_number AS invoice_number
      FROM checks ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      LEFT JOIN invoices i ON ch.invoice_id = i.id
      WHERE ch.status = 'cleared' AND ch.cleared_shift_id = ?
      ORDER BY ch.cleared_at ASC, ch.id ASC
      `,
      [shiftId]
    )
  }

  findPaginated(params: CheckListParams = {}): {
    items: Check[]
    total: number
    page: number
    pageSize: number
  } {
    const page = Number.isFinite(params.page) ? Math.max(1, Math.floor(params.page!)) : 1
    const rawPageSize = Number.isFinite(params.pageSize) ? Math.floor(params.pageSize!) : 10
    const pageSize = Math.min(100, Math.max(1, rawPageSize))

    const conditions: string[] = []
    const queryParams: Array<string | number> = []

    const search = params.search?.trim()
    if (search) {
      const term = `%${search}%`
      conditions.push(`(
        ch.check_number LIKE ?
        OR COALESCE(ch.bank_name, '') LIKE ?
        OR COALESCE(c.name, '') LIKE ?
        OR COALESCE(c.phone, '') LIKE ?
        OR COALESCE(i.invoice_number, '') LIKE ?
        OR COALESCE(ch.notes, '') LIKE ?
      )`)
      queryParams.push(term, term, term, term, term, term)
    }

    if (params.status && params.status !== 'all') {
      conditions.push(`ch.status = ?`)
      queryParams.push(params.status)
    }

    const startDate = params.startDate?.trim()
    if (startDate) {
      conditions.push(`ch.registered_date >= ?`)
      queryParams.push(startDate)
    }

    const endDate = params.endDate?.trim()
    if (endDate) {
      conditions.push(`ch.registered_date <= ?`)
      queryParams.push(endDate)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const sortExpressions: Record<CheckSortField, string> = {
      created_at: 'ch.created_at',
      due_date: 'ch.due_date',
      amount: 'ch.amount',
      customer_name: "COALESCE(c.name, '')",
      status: 'ch.status'
    }
    const sortBy: CheckSortField =
      params.sortBy && params.sortBy in sortExpressions ? params.sortBy : 'created_at'
    const direction = params.sortOrder === 'asc' ? 'ASC' : 'DESC'
    const orderExpression = sortExpressions[sortBy]

    const total =
      this._rawQueryOne<{ count: number }>(
        `
        SELECT COUNT(*) as count
        FROM checks ch
        LEFT JOIN customers c ON ch.customer_id = c.id
        LEFT JOIN invoices i ON ch.invoice_id = i.id
        ${whereClause}
        `,
        queryParams
      )?.count ?? 0

    const items = this._rawQuery<Check>(
      `
      SELECT
        ch.*,
        c.name AS customer_name,
        c.phone AS customer_phone,
        i.invoice_number AS invoice_number
      FROM checks ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      LEFT JOIN invoices i ON ch.invoice_id = i.id
      ${whereClause}
      ORDER BY ${orderExpression} ${direction}, ch.id ${direction}
      LIMIT ? OFFSET ?
      `,
      [...queryParams, pageSize, (page - 1) * pageSize]
    )

    return { items, total, page, pageSize }
  }

  getSummary(): CheckSummary {
    const rows = this._rawQuery<{ status: CheckStatus; count: number; total: number }>(`
      SELECT status, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
      FROM checks
      GROUP BY status
    `)

    const summary: CheckSummary = {
      total: 0,
      pending_count: 0,
      pending_total: 0,
      cleared_count: 0,
      cleared_total: 0,
      bounced_count: 0,
      bounced_total: 0
    }

    for (const row of rows) {
      summary.total += row.count
      if (row.status === 'pending') {
        summary.pending_count = row.count
        summary.pending_total = row.total
      } else if (row.status === 'cleared') {
        summary.cleared_count = row.count
        summary.cleared_total = row.total
      } else if (row.status === 'bounced') {
        summary.bounced_count = row.count
        summary.bounced_total = row.total
      }
    }

    return summary
  }

  create(data: CreateCheckInput & { status?: CheckStatus; cleared_at?: string | null; cleared_shift_id?: number | null }): number {
    const now = new Date().toISOString()
    return this._insert({
      customer_id: data.customer_id,
      invoice_id: data.invoice_id ?? null,
      payment_id: data.payment_id ?? null,
      check_number: data.check_number.trim(),
      bank_name: data.bank_name?.trim() || null,
      amount: data.amount,
      registered_date: data.registered_date,
      due_date: data.due_date,
      status: data.status ?? 'pending',
      cleared_at: data.cleared_at ?? null,
      cleared_shift_id: data.cleared_shift_id ?? null,
      notes: data.notes?.trim() || null,
      created_at: now,
      updated_at: now
    })
  }

  updateById(id: number, data: Partial<Check>): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
  }

  deleteById(id: number): void {
    this._delete(id)
  }

  deleteByInvoice(invoiceId: number): void {
    this._rawExecute(`DELETE FROM checks WHERE invoice_id = ?`, [invoiceId])
  }

  deletePendingByInvoice(invoiceId: number): void {
    this._rawExecute(`DELETE FROM checks WHERE invoice_id = ? AND status = 'pending'`, [invoiceId])
  }
}
