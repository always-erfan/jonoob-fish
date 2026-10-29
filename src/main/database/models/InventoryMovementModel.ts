import { BaseModel } from '../BaseModel'
import type { InventoryMovement, CreateInventoryMovementInput } from '../../../shared/types'

export class InventoryMovementModel extends BaseModel {
  get tableName(): string {
    return 'inventory_movements'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS inventory_movements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        quantity REAL NOT NULL,
        reason TEXT,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_inventory_movements_product ON inventory_movements(product_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_inventory_movements_type ON inventory_movements(type)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_inventory_movements_date ON inventory_movements(created_at)
    `)
  }

  findAll(): InventoryMovement[] {
    return this._rawQuery<InventoryMovement>(`
      SELECT * FROM inventory_movements ORDER BY created_at DESC
    `)
  }

  findById(id: number): InventoryMovement | undefined {
    return this._rawQueryOne<InventoryMovement>(
      `
      SELECT * FROM inventory_movements WHERE id = ?
    `,
      [id]
    )
  }

  findByProduct(productId: number): InventoryMovement[] {
    return this._rawQuery<InventoryMovement>(
      `
      SELECT * FROM inventory_movements
      WHERE product_id = ?
      ORDER BY created_at DESC
    `,
      [productId]
    )
  }

  findByType(type: string): InventoryMovement[] {
    return this._rawQuery<InventoryMovement>(
      `
      SELECT * FROM inventory_movements
      WHERE type = ?
      ORDER BY created_at DESC
    `,
      [type]
    )
  }

  create(data: CreateInventoryMovementInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  getNetMovement(productId: number, startDate?: string, endDate?: string): number {
    let sql = `
      SELECT COALESCE(SUM(quantity), 0) as net
      FROM inventory_movements
      WHERE product_id = ?
    `
    const params: any[] = [productId]

    if (startDate && endDate) {
      sql += ` AND DATE(created_at) BETWEEN ? AND ?`
      params.push(startDate, endDate)
    }

    const result = this._rawQueryOne<{ net: number }>(sql, params)
    return result?.net ?? 0
  }

  getProductMovementsSummary(productId: number): {
    total_in: number
    total_out: number
    net: number
  } {
    const result = this._rawQueryOne<{
      total_in: number
      total_out: number
      net: number
    }>(
      `
      SELECT
        COALESCE(SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END), 0) as total_in,
        COALESCE(SUM(CASE WHEN quantity < 0 THEN ABS(quantity) ELSE 0 END), 0) as total_out,
        COALESCE(SUM(quantity), 0) as net
      FROM inventory_movements
      WHERE product_id = ?
    `,
      [productId]
    )

    return {
      total_in: result?.total_in ?? 0,
      total_out: result?.total_out ?? 0,
      net: result?.net ?? 0
    }
  }
}
