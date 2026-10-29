import { BaseModel } from '../BaseModel'
import type { ActivityLog, CreateActivityLogInput } from '../../../shared/types'

export class ActivityLogModel extends BaseModel {
  get tableName(): string {
    return 'activity_logs'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        shift_id INTEGER,
        action TEXT NOT NULL,
        entity_type TEXT,
        entity_id INTEGER,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (shift_id) REFERENCES shifts(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON activity_logs(user_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_shift ON activity_logs(shift_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_date ON activity_logs(created_at)
    `)
  }

  findAll(limit: number = 100): ActivityLog[] {
    return this._rawQuery<ActivityLog>(
      `
      SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ?
    `,
      [limit]
    )
  }

  findById(id: number): ActivityLog | undefined {
    return this._rawQueryOne<ActivityLog>(
      `
      SELECT * FROM activity_logs WHERE id = ?
    `,
      [id]
    )
  }

  findByUser(userId: number, limit: number = 100): ActivityLog[] {
    return this._rawQuery<ActivityLog>(
      `
      SELECT * FROM activity_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `,
      [userId, limit]
    )
  }

  findByShift(shiftId: number, limit: number = 100): ActivityLog[] {
    return this._rawQuery<ActivityLog>(
      `
      SELECT * FROM activity_logs
      WHERE shift_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `,
      [shiftId, limit]
    )
  }

  create(data: CreateActivityLogInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  log(data: CreateActivityLogInput): number {
    return this.create(data)
  }
}
