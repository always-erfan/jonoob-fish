import { BaseModel } from '../BaseModel'
import type { Product, CreateProductInput, UpdateProductInput } from '../../../shared/types'

export class ProductModel extends BaseModel {
  get tableName(): string {
    return 'products'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        barcode TEXT UNIQUE,
        sku TEXT NOT NULL UNIQUE,
        category_id INTEGER NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        purchase_price REAL NOT NULL DEFAULT 0,
        sale_price REAL NOT NULL DEFAULT 0,
        current_stock REAL DEFAULT 0,
        min_stock REAL DEFAULT 0,
        description TEXT,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_products_active ON products(active)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode)
    `)
  }

  findAll(): Product[] {
    return this._rawQuery<Product>(`
      SELECT * FROM products ORDER BY name
    `)
  }

  findAllActive(): Product[] {
    return this._rawQuery<Product>(`
      SELECT * FROM products WHERE active = 1 ORDER BY name
    `)
  }

  findById(id: number): Product | undefined {
    return this._rawQueryOne<Product>(
      `
      SELECT * FROM products WHERE id = ?
    `,
      [id]
    )
  }

  findByCategory(categoryId: number): Product[] {
    return this._rawQuery<Product>(
      `
      SELECT * FROM products WHERE category_id = ? AND active = 1 ORDER BY name
    `,
      [categoryId]
    )
  }

  findByBarcode(barcode: string): Product | undefined {
    return this._rawQueryOne<Product>(
      `
      SELECT * FROM products WHERE barcode = ? AND active = 1
    `,
      [barcode]
    )
  }

  findBySku(sku: string): Product | undefined {
    return this._rawQueryOne<Product>(
      `
      SELECT * FROM products WHERE sku = ? AND active = 1
    `,
      [sku]
    )
  }

  search(query: string): Product[] {
    return this._rawQuery<Product>(
      `
      SELECT * FROM products
      WHERE active = 1 AND (name LIKE ? OR barcode LIKE ? OR sku LIKE ?)
      ORDER BY name
    `,
      [`%${query}%`, `%${query}%`, `%${query}%`]
    )
  }

  findLowStock(): Product[] {
    return this._rawQuery<Product>(`
      SELECT * FROM products
      WHERE active = 1 AND current_stock <= min_stock
      ORDER BY current_stock ASC
    `)
  }

  private generateUniqueSku(): string {
    const base = `AUTO-${Date.now().toString(36).toUpperCase()}`
    let candidate = base
    let counter = 1
    while (
      this._rawQueryOne<{ id: number }>(`SELECT id FROM products WHERE sku = ?`, [candidate])
    ) {
      candidate = `${base}-${counter++}`
    }
    return candidate
  }

  create(data: CreateProductInput): number {
    const now = new Date().toISOString()
    return this._insert({
      name: data.name,
      barcode: data.barcode?.trim() || null,
      sku: data.sku?.trim() || this.generateUniqueSku(),
      category_id: data.category_id,
      unit: data.unit,
      purchase_price: data.purchase_price ?? 0,
      sale_price: data.sale_price,
      current_stock: data.current_stock ?? 0,
      min_stock: data.min_stock ?? 0,
      description: data.description ?? null,
      active: data.active ?? 1,
      created_at: now,
      updated_at: now
    })
  }

  updateById(id: number, data: UpdateProductInput): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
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

  updateStock(productId: number, quantity: number): void {
    this._rawExecute(
      `
      UPDATE products
      SET current_stock = current_stock + ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [quantity, productId]
    )
  }

  reduceStock(productId: number, quantity: number): boolean {
    const product = this.findById(productId)
    if (!product) return false
    if (product.current_stock < quantity) return false

    this.updateStock(productId, -quantity)
    return true
  }

  setStock(productId: number, newStock: number): void {
    this._rawExecute(
      `
      UPDATE products
      SET current_stock = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [newStock, productId]
    )
  }

  getStock(productId: number): number {
    const product = this.findById(productId)
    return product?.current_stock ?? 0
  }
}
