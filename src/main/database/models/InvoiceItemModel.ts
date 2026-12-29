import { BaseModel } from '../BaseModel'
import type { InvoiceItem, CreateInvoiceItemInput } from '../../../shared/types'

export class InvoiceItemModel extends BaseModel {
  get tableName(): string {
    return 'invoice_items'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        product_name TEXT NOT NULL,
        quantity REAL NOT NULL DEFAULT 1,
        unit_price REAL NOT NULL DEFAULT 0,
        discount REAL DEFAULT 0,
        total REAL NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_invoice_items_product ON invoice_items(product_id)
    `)
  }

  findAll(): InvoiceItem[] {
    return this._rawQuery<InvoiceItem>(`
      SELECT * FROM invoice_items ORDER BY created_at
    `)
  }

  findById(id: number): InvoiceItem | undefined {
    return this._rawQueryOne<InvoiceItem>(
      `
      SELECT * FROM invoice_items WHERE id = ?
    `,
      [id]
    )
  }

  findByInvoice(invoiceId: number): InvoiceItem[] {
    return this._rawQuery<InvoiceItem>(
      `
      SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY id
    `,
      [invoiceId]
    )
  }

  findByProduct(productId: number): InvoiceItem[] {
    return this._rawQuery<InvoiceItem>(
      `
      SELECT * FROM invoice_items WHERE product_id = ? ORDER BY created_at DESC
    `,
      [productId]
    )
  }

  create(data: CreateInvoiceItemInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: Partial<InvoiceItem>): void {
    this._update(id, data)
  }

  deleteById(id: number): void {
    this._delete(id)
  }

  deleteByInvoice(invoiceId: number): void {
    this._rawExecute(
      `
      DELETE FROM invoice_items WHERE invoice_id = ?
    `,
      [invoiceId]
    )
  }

  getInvoiceTotal(invoiceId: number): number {
    const result = this._rawQueryOne<{ total: number }>(
      `
      SELECT COALESCE(SUM(total), 0) as total
      FROM invoice_items
      WHERE invoice_id = ?
    `,
      [invoiceId]
    )
    return result?.total ?? 0
  }

  getInvoiceItemCount(invoiceId: number): number {
    const result = this._rawQueryOne<{ count: number }>(
      `
      SELECT COUNT(*) as count
      FROM invoice_items
      WHERE invoice_id = ?
    `,
      [invoiceId]
    )
    return result?.count ?? 0
  }

  getNormalSalesBreakdownByShift(
    shiftId: number,
    status: 'completed' | 'voided' = 'completed'
  ): {
    weighted_gross: number
    weighted_discount: number
    weighted_net: number
    non_weighted_net: number
  } {
    const result = this._rawQueryOne<{
      weighted_gross: number
      weighted_discount: number
      weighted_net: number
      non_weighted_net: number
    }>(
      `
      SELECT
        COALESCE(SUM(CASE WHEN LOWER(COALESCE(p.unit, 'piece')) IN ('kg', 'gram')
          THEN ii.quantity * ii.unit_price ELSE 0 END), 0) as weighted_gross,
        COALESCE(SUM(CASE WHEN LOWER(COALESCE(p.unit, 'piece')) IN ('kg', 'gram')
          THEN ii.discount ELSE 0 END), 0) as weighted_discount,
        COALESCE(SUM(CASE WHEN LOWER(COALESCE(p.unit, 'piece')) IN ('kg', 'gram')
          THEN ii.total ELSE 0 END), 0) as weighted_net,
        COALESCE(SUM(CASE WHEN LOWER(COALESCE(p.unit, 'piece')) NOT IN ('kg', 'gram')
          THEN ii.total ELSE 0 END), 0) as non_weighted_net
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      JOIN products p ON ii.product_id = p.id
      WHERE i.shift_id = ?
        AND i.status = ?
        AND COALESCE(i.sale_type, 'normal') = 'normal'
      `,
      [shiftId, status]
    )

    return {
      weighted_gross: result?.weighted_gross ?? 0,
      weighted_discount: result?.weighted_discount ?? 0,
      weighted_net: result?.weighted_net ?? 0,
      non_weighted_net: result?.non_weighted_net ?? 0
    }
  }

  getNonWeightedSalesItemsByShift(shiftId: number): Array<{
    product_id: number
    product_name: string
    unit: string
    total_quantity: number
    total_sales: number
  }> {
    return this._rawQuery<{
      product_id: number
      product_name: string
      unit: string
      total_quantity: number
      total_sales: number
    }>(
      `
      SELECT
        ii.product_id,
        ii.product_name,
        LOWER(COALESCE(p.unit, 'piece')) as unit,
        SUM(ii.quantity) as total_quantity,
        SUM(ii.total) as total_sales
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      LEFT JOIN products p ON ii.product_id = p.id
      WHERE i.shift_id = ?
        AND i.status = 'completed'
        AND COALESCE(i.sale_type, 'normal') = 'normal'
        AND LOWER(COALESCE(p.unit, 'piece')) NOT IN ('kg', 'gram')
      GROUP BY ii.product_id, ii.product_name, LOWER(COALESCE(p.unit, 'piece'))
      ORDER BY total_sales DESC, ii.product_name ASC
      `,
      [shiftId]
    )
  }
}
