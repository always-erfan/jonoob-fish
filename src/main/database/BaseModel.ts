// src/main/database/BaseModel.ts

import Database from 'better-sqlite3'

export abstract class BaseModel {
  protected db: Database.Database

  constructor(db: Database.Database) {
    this.db = db
  }

  abstract get tableName(): string
  abstract createTable(): void

  // Base CRUD operations - all protected with _ prefix
  protected _findAll<T>(): T[] {
    return this.db.prepare(`SELECT * FROM ${this.tableName}`).all() as T[]
  }

  protected _findById<T>(id: number): T | undefined {
    return this.db
      .prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`)
      .get(id) as T | undefined
  }

  protected _insert(data: Record<string, any>): number {
    const keys = Object.keys(data)
    const values = Object.values(data)
    const placeholders = keys.map(() => '?').join(', ')

    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`
    )

    const result = stmt.run(...values)
    return result.lastInsertRowid as number
  }

  protected _update(id: number, data: Record<string, any>): void {
    const keys = Object.keys(data)
    if (keys.length === 0) return

    const setClause = keys.map((key) => `${key} = ?`).join(', ')
    const values = Object.values(data)

    this.db
      .prepare(`UPDATE ${this.tableName} SET ${setClause} WHERE id = ?`)
      .run(...values, id)
  }

  protected _delete(id: number): void {
    this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id)
  }

  protected _count(): number {
    const result = this.db
      .prepare(`SELECT COUNT(*) as count FROM ${this.tableName}`)
      .get() as { count: number }
    return result.count
  }

  protected _rawQuery<T>(sql: string, params: any[] = []): T[] {
    return this.db.prepare(sql).all(...params) as T[]
  }

  protected _rawQueryOne<T>(sql: string, params: any[] = []): T | undefined {
    return this.db.prepare(sql).get(...params) as T | undefined
  }

  protected _rawExecute(sql: string, params: any[] = []): void {
    this.db.prepare(sql).run(...params)
  }
}