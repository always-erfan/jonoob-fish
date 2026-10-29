import { BaseModel } from '../BaseModel'
import type { Shift, OpenShiftInput, CloseShiftInput } from '../../../shared/types'

export class ShiftModel extends BaseModel {
  get tableName(): string {
    return 'shifts'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type TEXT NOT NULL DEFAULT 'morning',
        start_time DATETIME NOT NULL,
        end_time DATETIME,
        opening_cash REAL DEFAULT 0,
        closing_cash REAL,
        expected_cash REAL,
        status TEXT DEFAULT 'open',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_shifts_status ON shifts(status)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_shifts_user ON shifts(user_id)
    `)
  }

  findAll(): Shift[] {
    return this._rawQuery<Shift>(`
      SELECT * FROM shifts ORDER BY start_time DESC
    `)
  }

  findById(id: number): Shift | undefined {
    return this._rawQueryOne<Shift>(
      `
      SELECT * FROM shifts WHERE id = ?
    `,
      [id]
    )
  }

  findOpenShift(): Shift | undefined {
    return this._rawQueryOne<Shift>(`
      SELECT * FROM shifts WHERE status = 'open' ORDER BY start_time DESC LIMIT 1
    `)
  }

  findUserShifts(userId: number): Shift[] {
    return this._rawQuery<Shift>(
      `
      SELECT * FROM shifts WHERE user_id = ? ORDER BY start_time DESC
    `,
      [userId]
    )
  }

  findByDate(date: string): Shift[] {
    return this._rawQuery<Shift>(
      `
      SELECT * FROM shifts WHERE DATE(start_time) = ? ORDER BY start_time
    `,
      [date]
    )
  }

  openShift(data: OpenShiftInput): number {
    return this._insert({
      ...data,
      opening_cash: data.opening_cash ?? 0,
      start_time: new Date().toISOString(),
      status: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  closeShift(shiftId: number, data: CloseShiftInput): void {
    this._update(shiftId, {
      ...data,
      end_time: new Date().toISOString(),
      status: 'closed',
      updated_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: Partial<Shift>): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
  }
}
