import { BaseModel } from '../BaseModel'

export interface InvoiceCreditPayment {
    id?: number
    invoice_id: number
    payment_id: number
    amount: number
    created_at?: string
}

export interface CreateInvoiceCreditPaymentInput {
    invoice_id: number
    payment_id: number
    amount: number
}

export class InvoiceCreditPaymentModel extends BaseModel {
    get tableName(): string {
        return 'invoice_credit_payments'
    }

    createTable(): void {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS invoice_credit_payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        payment_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
      )
    `)

        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_icp_invoice ON invoice_credit_payments(invoice_id)
    `)
        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_icp_payment ON invoice_credit_payments(payment_id)
    `)
    }

    findAll(): InvoiceCreditPayment[] {
        return this._rawQuery<InvoiceCreditPayment>(`
      SELECT * FROM invoice_credit_payments ORDER BY created_at DESC
    `)
    }

    findById(id: number): InvoiceCreditPayment | undefined {
        return this._rawQueryOne<InvoiceCreditPayment>(
            `SELECT * FROM invoice_credit_payments WHERE id = ?`,
            [id]
        )
    }

    findByInvoice(invoiceId: number): InvoiceCreditPayment[] {
        return this._rawQuery<InvoiceCreditPayment>(
            `SELECT * FROM invoice_credit_payments WHERE invoice_id = ? ORDER BY created_at DESC`,
            [invoiceId]
        )
    }

    findByPayment(paymentId: number): InvoiceCreditPayment[] {
        return this._rawQuery<InvoiceCreditPayment>(
            `SELECT * FROM invoice_credit_payments WHERE payment_id = ? ORDER BY created_at DESC`,
            [paymentId]
        )
    }

    findByCustomer(customerId: number): InvoiceCreditPayment[] {
        return this._rawQuery<InvoiceCreditPayment>(
            `
      SELECT icp.* FROM invoice_credit_payments icp
      INNER JOIN invoices i ON icp.invoice_id = i.id
      WHERE i.customer_id = ?
      ORDER BY icp.created_at DESC
      `,
            [customerId]
        )
    }

    getPaidAmountForInvoice(invoiceId: number): number {
        const result = this._rawQueryOne<{ total: number }>(
            `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM invoice_credit_payments
      WHERE invoice_id = ?
      `,
            [invoiceId]
        )
        return result?.total ?? 0
    }

    getRemainingCreditForInvoice(invoiceId: number): number {
        const invoice = this._rawQueryOne<{ total: number; paid: number }>(
            `
      SELECT 
        i.total,
        COALESCE(SUM(icp.amount), 0) as paid
      FROM invoices i
      LEFT JOIN invoice_credit_payments icp ON i.id = icp.invoice_id
      WHERE i.id = ?
      GROUP BY i.id
      `,
            [invoiceId]
        )
        if (!invoice) return 0
        return Math.max(0, invoice.total - invoice.paid)
    }

    getCreditInvoicesByCustomer(customerId: number): Array<{
        invoice_id: number
        invoice_number: string
        total: number
        paid: number
        remaining: number
        created_at: string
    }> {
        return this._rawQuery<{
            invoice_id: number
            invoice_number: string
            total: number
            paid: number
            remaining: number
            created_at: string
        }>(
            `
      SELECT 
        i.id as invoice_id,
        i.invoice_number,
        i.total,
        COALESCE(SUM(icp.amount), 0) as paid,
        MAX(0, i.total - COALESCE(SUM(icp.amount), 0)) as remaining,
        i.created_at
      FROM invoices i
      LEFT JOIN invoice_credit_payments icp ON i.id = icp.invoice_id
      WHERE i.customer_id = ? 
        AND i.status = 'completed'
        AND EXISTS (
          SELECT 1 FROM payments p 
          WHERE p.invoice_id = i.id AND p.is_credit = 1
        )
      GROUP BY i.id
      HAVING remaining > 0
      ORDER BY i.created_at ASC
      `,
            [customerId]
        )
    }

    create(data: CreateInvoiceCreditPaymentInput): number {
        return this._insert({
            ...data,
            created_at: new Date().toISOString()
        })
    }

    deleteById(id: number): void {
        this._delete(id)
    }

    deleteByPayment(paymentId: number): void {
        this._rawExecute(
            `DELETE FROM invoice_credit_payments WHERE payment_id = ?`,
            [paymentId]
        )
    }
}