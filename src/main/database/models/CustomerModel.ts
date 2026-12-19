import { BaseModel } from '../BaseModel'
import type {
  Customer,
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerListParams,
  CustomerLedgerEntry,
  CustomerTransaction
} from '../../../shared/types'

export class CustomerModel extends BaseModel {
  get tableName(): string {
    return 'customers'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        notes TEXT,
        credit REAL DEFAULT 0,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_customers_active ON customers(active)
    `)
  }

  findAll(): Customer[] {
    return this._rawQuery<Customer>(`
      SELECT * FROM customers ORDER BY name
    `)
  }

  findAllActive(): Customer[] {
    return this._rawQuery<Customer>(`
      SELECT * FROM customers WHERE active = 1 ORDER BY name
    `)
  }

  findById(id: number): Customer | undefined {
    return this._rawQueryOne<Customer>(
      `
      SELECT * FROM customers WHERE id = ?
    `,
      [id]
    )
  }

  findByPhone(phone: string): Customer | undefined {
    return this._rawQueryOne<Customer>(
      `
      SELECT * FROM customers WHERE phone = ? AND active = 1
    `,
      [phone]
    )
  }

  search(query: string): Customer[] {
    return this._rawQuery<Customer>(
      `
      SELECT * FROM customers
      WHERE active = 1 AND (name LIKE ? OR phone LIKE ?)
      ORDER BY name
    `,
      [`%${query}%`, `%${query}%`]
    )
  }

  findPaginated(params: CustomerListParams = {}): {
    items: Customer[]
    total: number
    page: number
    pageSize: number
  } {
    const page = Number.isFinite(params.page) ? Math.max(1, Math.floor(params.page!)) : 1
    const rawPageSize = Number.isFinite(params.pageSize) ? Math.floor(params.pageSize!) : 10
    const pageSize = Math.min(100, Math.max(1, rawPageSize))

    const conditions: string[] = ['active = 1']
    const queryParams: string[] = []

    const search = params.search?.trim()
    if (search) {
      const term = `%${search}%`
      conditions.push(`(name LIKE ? OR COALESCE(phone, '') LIKE ? OR COALESCE(address, '') LIKE ?)`)
      queryParams.push(term, term, term)
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`
    const total =
      this._rawQueryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM customers ${whereClause}`,
        queryParams
      )?.count ?? 0

    const items = this._rawQuery<Customer>(
      `
      SELECT * FROM customers
      ${whereClause}
      ORDER BY name ASC, id ASC
      LIMIT ? OFFSET ?
      `,
      [...queryParams, pageSize, (page - 1) * pageSize]
    )

    return { items, total, page, pageSize }
  }

  findDebtors(): Customer[] {
    return this._rawQuery<Customer>(`
      SELECT * FROM customers
      WHERE active = 1 AND credit > 0
      ORDER BY credit DESC
    `)
  }

  create(data: CreateCustomerInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: UpdateCustomerInput): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
  }

  updateCredit(customerId: number, amount: number): void {
    this._rawExecute(
      `
      UPDATE customers
      SET credit = credit + ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [amount, customerId]
    )
  }

  settleCredit(customerId: number): void {
    this._rawExecute(
      `
      UPDATE customers
      SET credit = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [customerId]
    )
  }

  deactivate(id: number): void {
    this._update(id, {
      active: 0,
      updated_at: new Date().toISOString()
    })
  }

  activate(id: number): void {
    this._update(id, {
      active: 1,
      updated_at: new Date().toISOString()
    })
  }

  deleteById(id: number): void {
    this._delete(id)
  }

  getCustomerLedger(customerId: number): CustomerLedgerEntry[] {
    // Combine transactions with running balance
    const transactions = this._rawQuery<CustomerTransaction>(
      `
    SELECT * FROM customer_transactions
    WHERE customer_id = ?
    ORDER BY created_at ASC, id ASC
    `,
      [customerId]
    )

    let balance = 0
    return transactions.map(t => {
      balance += t.amount
      return {
        id: t.id!,
        type: t.type,
        amount: t.amount,
        description: t.description ?? null,
        invoice_number: null, // Will be enriched by service layer
        created_at: t.created_at!,
        balance_after: balance
      }
    })
  }
}
