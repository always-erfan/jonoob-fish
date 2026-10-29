import { BaseModel } from '../BaseModel'

export interface SettingData {
  id?: number
  key: string
  value: string
  description?: string | null
  updated_at?: string
}

export class SettingModel extends BaseModel {
  get tableName(): string {
    return 'settings'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT NOT NULL UNIQUE,
        value TEXT NOT NULL,
        description TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)
  }

  findAll(): SettingData[] {
    return this._rawQuery<SettingData>(`
      SELECT * FROM settings ORDER BY key
    `)
  }

  findByKey(key: string): SettingData | undefined {
    return this._rawQueryOne<SettingData>(
      `
      SELECT * FROM settings WHERE key = ?
    `,
      [key]
    )
  }

  create(data: { key: string; value: string; description?: string }): number {
    return this._insert({
      ...data,
      updated_at: new Date().toISOString()
    })
  }

  updateByKey(key: string, data: { value?: string; description?: string }): void {
    this._rawExecute(
      `UPDATE settings SET value = COALESCE(?, value), description = COALESCE(?, description), updated_at = CURRENT_TIMESTAMP WHERE key = ?`,
      [data.value ?? null, data.description ?? null, key]
    )
  }

  deleteByKey(key: string): void {
    this._rawExecute(`DELETE FROM settings WHERE key = ?`, [key])
  }
}
