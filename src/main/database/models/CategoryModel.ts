import { BaseModel } from '../BaseModel'
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '../../../shared/types'

export class CategoryModel extends BaseModel {
  get tableName(): string {
    return 'categories'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)
  }

  findAll(): Category[] {
    return this._rawQuery<Category>(`
      SELECT * FROM categories ORDER BY name
    `)
  }

  findAllActive(): Category[] {
    return this._rawQuery<Category>(`
      SELECT * FROM categories WHERE active = 1 ORDER BY name
    `)
  }

  findById(id: number): Category | undefined {
    return this._rawQueryOne<Category>(
      `
      SELECT * FROM categories WHERE id = ?
    `,
      [id]
    )
  }

  create(data: CreateCategoryInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: UpdateCategoryInput): void {
    this._update(id, data)
  }

  deactivate(id: number): void {
    this._update(id, { active: 0 })
  }

  activate(id: number): void {
    this._update(id, { active: 1 })
  }

  deleteById(id: number): void {
    this._delete(id)
  }
}
