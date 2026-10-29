import { BaseModel } from '../BaseModel'
import type { User, CreateUserInput, UpdateUserInput } from '../../../shared/types'

export class UserModel extends BaseModel {
  get tableName(): string {
    return 'users'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'cashier',
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_users_active ON users(active)
    `)
  }

  findAll(): User[] {
    return this._rawQuery<User>(`
      SELECT * FROM users ORDER BY full_name
    `)
  }

  findAllActive(): User[] {
    return this._rawQuery<User>(`
      SELECT * FROM users WHERE active = 1 ORDER BY full_name
    `)
  }

  findById(id: number): User | undefined {
    return this._rawQueryOne<User>(
      `
      SELECT * FROM users WHERE id = ?
    `,
      [id]
    )
  }

  findByUsername(username: string): User | undefined {
    return this._rawQueryOne<User>(
      `
      SELECT * FROM users WHERE username = ? AND active = 1
    `,
      [username]
    )
  }

  create(data: CreateUserInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: UpdateUserInput): void {
    this._update(id, {
      ...data,
      updated_at: new Date().toISOString()
    })
  }

  updatePassword(id: number, newPasswordHash: string): void {
    this._update(id, {
      password_hash: newPasswordHash,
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
}
