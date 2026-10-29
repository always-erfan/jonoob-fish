import { BaseModel } from '../BaseModel'
import type { Expense, CreateExpenseInput } from '../../../shared/types'

export class ExpenseModel extends BaseModel {
  get tableName(): string {
    return 'expenses'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shift_id INTEGER NOT NULL,
        amount REAL NOT NULL DEFAULT 0,
        category TEXT,
        description TEXT NOT NULL,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shift_id) REFERENCES shifts(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_expenses_shift ON expenses(shift_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(created_at)
    `)
  }

  findAll(): Expense[] {
    return this._rawQuery<Expense>(`
      SELECT * FROM expenses ORDER BY created_at DESC
    `)
  }

  findById(id: number): Expense | undefined {
    return this._rawQueryOne<Expense>(
      `
      SELECT * FROM expenses WHERE id = ?
    `,
      [id]
    )
  }

  findByShift(shiftId: number): Expense[] {
    return this._rawQuery<Expense>(
      `
      SELECT * FROM expenses WHERE shift_id = ? ORDER BY created_at
    `,
      [shiftId]
    )
  }

  create(data: CreateExpenseInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: Partial<Expense>): void {
    this._update(id, data)
  }

  deleteById(id: number): void {
    this._delete(id)
  }

  getTotalByShift(shiftId: number): number {
    const result = this._rawQueryOne<{ total: number }>(
      `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE shift_id = ?
    `,
      [shiftId]
    )
    return result?.total ?? 0
  }
}
