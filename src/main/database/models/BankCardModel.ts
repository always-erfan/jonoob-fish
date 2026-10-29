import { BaseModel } from '../BaseModel'
import type { BankCard, CreateBankCardInput, UpdateBankCardInput } from '../../../shared/types'

export class BankCardModel extends BaseModel {
  get tableName(): string {
    return 'bank_cards'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bank_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bank_name TEXT NOT NULL,
        card_number TEXT NOT NULL UNIQUE,
        holder_name TEXT,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_bank_cards_active ON bank_cards(active)
    `)
  }

  findAll(): BankCard[] {
    return this._rawQuery<BankCard>(`
      SELECT * FROM bank_cards ORDER BY bank_name
    `)
  }

  findAllActive(): BankCard[] {
    return this._rawQuery<BankCard>(`
      SELECT * FROM bank_cards WHERE active = 1 ORDER BY bank_name
    `)
  }

  findById(id: number): BankCard | undefined {
    return this._rawQueryOne<BankCard>(
      `
      SELECT * FROM bank_cards WHERE id = ?
    `,
      [id]
    )
  }

  findByCardNumber(cardNumber: string): BankCard | undefined {
    return this._rawQueryOne<BankCard>(
      `
      SELECT * FROM bank_cards WHERE card_number = ? AND active = 1
    `,
      [cardNumber]
    )
  }

  create(data: CreateBankCardInput): number {
    return this._insert({
      ...data,
      created_at: new Date().toISOString()
    })
  }

  updateById(id: number, data: UpdateBankCardInput): void {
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
