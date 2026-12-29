import { BaseModel } from '../BaseModel'

export type CustomerTransactionType = 'credit_created' | 'payment_received' | 'manual_adjustment'

export interface CustomerTransaction {
    id?: number
    customer_id: number
    type: CustomerTransactionType
    amount: number
    reference_invoice_id?: number | null
    reference_payment_id?: number | null
    description?: string | null
    created_at?: string
}

export interface CreateCustomerTransactionInput {
    customer_id: number
    type: CustomerTransactionType
    amount: number
    reference_invoice_id?: number | null
    reference_payment_id?: number | null
    description?: string | null
}

export class CustomerTransactionModel extends BaseModel {
    get tableName(): string {
        return 'customer_transactions'
    }

    createTable(): void {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS customer_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('credit_created', 'payment_received', 'manual_adjustment')),
        amount REAL NOT NULL,
        reference_invoice_id INTEGER,
        reference_payment_id INTEGER,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (reference_invoice_id) REFERENCES invoices(id),
        FOREIGN KEY (reference_payment_id) REFERENCES payments(id)
      )
    `)

        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ct_customer ON customer_transactions(customer_id)
    `)
        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ct_type ON customer_transactions(type)
    `)
        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ct_created ON customer_transactions(created_at)
    `)
    }

    findAll(): CustomerTransaction[] {
        return this._rawQuery<CustomerTransaction>(`
      SELECT * FROM customer_transactions ORDER BY created_at DESC
    `)
    }

    findById(id: number): CustomerTransaction | undefined {
        return this._rawQueryOne<CustomerTransaction>(
            `SELECT * FROM customer_transactions WHERE id = ?`,
            [id]
        )
    }

    findByCustomer(customerId: number): CustomerTransaction[] {
        return this._rawQuery<CustomerTransaction>(
            `SELECT * FROM customer_transactions WHERE customer_id = ? ORDER BY created_at DESC`,
            [customerId]
        )
    }

    findByInvoice(invoiceId: number): CustomerTransaction[] {
        return this._rawQuery<CustomerTransaction>(
            `SELECT * FROM customer_transactions WHERE reference_invoice_id = ? ORDER BY created_at DESC`,
            [invoiceId]
        )
    }

    findByPayment(paymentId: number): CustomerTransaction[] {
        return this._rawQuery<CustomerTransaction>(
            `SELECT * FROM customer_transactions WHERE reference_payment_id = ? ORDER BY created_at DESC`,
            [paymentId]
        )
    }

    findByShift(shiftId: number): CustomerTransaction[] {
        return this._rawQuery<CustomerTransaction>(
            `
      SELECT ct.* FROM customer_transactions ct
      LEFT JOIN invoices i ON ct.reference_invoice_id = i.id
      LEFT JOIN payments p ON ct.reference_payment_id = p.id
      WHERE i.shift_id = ? OR p.invoice_id IN (SELECT id FROM invoices WHERE shift_id = ?)
      ORDER BY ct.created_at DESC
      `,
            [shiftId, shiftId]
        )
    }

    getCreditCreatedTotal(customerId: number): number {
        const result = this._rawQueryOne<{ total: number }>(
            `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM customer_transactions
      WHERE customer_id = ? AND type = 'credit_created'
      `,
            [customerId]
        )
        return result?.total ?? 0
    }

    getPaymentReceivedTotal(customerId: number): number {
        const result = this._rawQueryOne<{ total: number }>(
            `
      SELECT COALESCE(SUM(ABS(amount)), 0) as total
      FROM customer_transactions
      WHERE customer_id = ? AND type = 'payment_received'
      `,
            [customerId]
        )
        return result?.total ?? 0
    }

    getSettlementTotalByShift(shiftId: number): number {
        const result = this._rawQueryOne<{ total: number }>(
            `
      SELECT COALESCE(SUM(ABS(ct.amount)), 0) as total
      FROM customer_transactions ct
      INNER JOIN payments p ON ct.reference_payment_id = p.id
      INNER JOIN invoices i ON p.invoice_id = i.id
      WHERE i.shift_id = ? AND ct.type = 'payment_received'
      `,
            [shiftId]
        )
        return result?.total ?? 0
    }

    create(data: CreateCustomerTransactionInput): number {
        return this._insert({
            ...data,
            created_at: new Date().toISOString()
        })
    }

    deleteById(id: number): void {
        this._delete(id)
    }

    deleteByInvoice(invoiceId: number): void {
        this._rawExecute(
            `
      DELETE FROM customer_transactions
      WHERE reference_invoice_id = ?
        OR reference_payment_id IN (SELECT id FROM payments WHERE invoice_id = ?)
      `,
            [invoiceId, invoiceId]
        )
    }
}