import { BaseModel } from '../BaseModel'
import type {
  Tip,
  TipPayout,
  TipEmployeeBalance,
  TipShiftSummary,
  TipStatus
} from '../../../shared/types'

export interface CreateTipRow {
  shift_id: number
  invoice_id?: number | null
  employee_name: string
  amount: number
  method: 'cash' | 'card'
  bank_card_id?: number | null
  note?: string | null
}

export interface CreateTipPayoutRow {
  tip_id: number
  shift_id: number
  employee_name: string
  amount: number
  note?: string | null
}

export class TipModel extends BaseModel {
  get tableName(): string {
    return 'tips'
  }

  createTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tips (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shift_id INTEGER NOT NULL,
        invoice_id INTEGER,
        employee_name TEXT NOT NULL,
        amount REAL NOT NULL DEFAULT 0,
        method TEXT NOT NULL DEFAULT 'cash',
        bank_card_id INTEGER,
        note TEXT,
        paid_amount REAL NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shift_id) REFERENCES shifts(id),
        FOREIGN KEY (invoice_id) REFERENCES invoices(id),
        FOREIGN KEY (bank_card_id) REFERENCES bank_cards(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tips_shift ON tips(shift_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tips_invoice ON tips(invoice_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tips_employee ON tips(employee_name)
    `)

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tip_payouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tip_id INTEGER NOT NULL,
        shift_id INTEGER NOT NULL,
        employee_name TEXT NOT NULL,
        amount REAL NOT NULL DEFAULT 0,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tip_id) REFERENCES tips(id) ON DELETE CASCADE,
        FOREIGN KEY (shift_id) REFERENCES shifts(id)
      )
    `)

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tip_payouts_shift ON tip_payouts(shift_id)
    `)
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tip_payouts_tip ON tip_payouts(tip_id)
    `)
  }

  private decorateTip(tip: Tip): Tip {
    const paidAmount = Number(tip.paid_amount ?? 0)
    const remaining = Math.max(0, Number(tip.amount ?? 0) - paidAmount)
    let status: TipStatus = 'unpaid'
    if (remaining <= 0.001) status = 'paid'
    else if (paidAmount > 0.001) status = 'partial'

    return {
      ...tip,
      paid_amount: paidAmount,
      remaining_amount: remaining,
      status
    }
  }

  create(data: CreateTipRow): number {
    const now = new Date().toISOString()
    return this._insert({
      ...data,
      paid_amount: 0,
      created_at: now,
      updated_at: now
    })
  }

  findById(id: number): Tip | undefined {
    const tip = this._rawQueryOne<Tip>(
      `
      SELECT t.*, i.invoice_number, bc.bank_name
      FROM tips t
      LEFT JOIN invoices i ON i.id = t.invoice_id
      LEFT JOIN bank_cards bc ON bc.id = t.bank_card_id
      WHERE t.id = ?
      `,
      [id]
    )
    return tip ? this.decorateTip(tip) : undefined
  }

  findAll(): Tip[] {
    return this._rawQuery<Tip>(
      `
      SELECT t.*, i.invoice_number, bc.bank_name
      FROM tips t
      LEFT JOIN invoices i ON i.id = t.invoice_id
      LEFT JOIN bank_cards bc ON bc.id = t.bank_card_id
      ORDER BY t.created_at DESC, t.id DESC
      `
    ).map((tip) => this.decorateTip(tip))
  }

  findByShift(shiftId: number): Tip[] {
    return this._rawQuery<Tip>(
      `
      SELECT t.*, i.invoice_number, bc.bank_name
      FROM tips t
      LEFT JOIN invoices i ON i.id = t.invoice_id
      LEFT JOIN bank_cards bc ON bc.id = t.bank_card_id
      WHERE t.shift_id = ?
      ORDER BY t.created_at ASC, t.id ASC
      `,
      [shiftId]
    ).map((tip) => this.decorateTip(tip))
  }

  findOutstandingByEmployee(employeeName: string): Tip[] {
    return this._rawQuery<Tip>(
      `
      SELECT t.*, i.invoice_number, bc.bank_name
      FROM tips t
      LEFT JOIN invoices i ON i.id = t.invoice_id
      LEFT JOIN bank_cards bc ON bc.id = t.bank_card_id
      WHERE t.employee_name = ?
        AND (t.amount - t.paid_amount) > 0.001
      ORDER BY t.created_at ASC, t.id ASC
      `,
      [employeeName]
    ).map((tip) => this.decorateTip(tip))
  }

  updatePaidAmount(id: number, paidAmount: number): void {
    this._update(id, {
      paid_amount: paidAmount,
      updated_at: new Date().toISOString()
    })
  }

  createPayout(data: CreateTipPayoutRow): number {
    const result = this.db
      .prepare(
        `
        INSERT INTO tip_payouts (tip_id, shift_id, employee_name, amount, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        data.tip_id,
        data.shift_id,
        data.employee_name,
        data.amount,
        data.note ?? null,
        new Date().toISOString()
      )
    return result.lastInsertRowid as number
  }

  findPayoutsByShift(shiftId: number): TipPayout[] {
    return this._rawQuery<TipPayout>(
      `
      SELECT
        p.*,
        i.invoice_number,
        t.shift_id as tip_shift_id
      FROM tip_payouts p
      JOIN tips t ON t.id = p.tip_id
      LEFT JOIN invoices i ON i.id = t.invoice_id
      WHERE p.shift_id = ?
      ORDER BY p.created_at ASC, p.id ASC
      `,
      [shiftId]
    )
  }

  deleteByInvoice(invoiceId: number): void {
    this._rawExecute(
      `DELETE FROM tip_payouts WHERE tip_id IN (SELECT id FROM tips WHERE invoice_id = ?)`,
      [invoiceId]
    )
    this._rawExecute(`DELETE FROM tips WHERE invoice_id = ?`, [invoiceId])
  }

  findAllPayouts(): TipPayout[] {
    return this._rawQuery<TipPayout>(
      `
      SELECT
        p.*,
        i.invoice_number,
        t.shift_id as tip_shift_id
      FROM tip_payouts p
      JOIN tips t ON t.id = p.tip_id
      LEFT JOIN invoices i ON i.id = t.invoice_id
      ORDER BY p.created_at DESC, p.id DESC
      `
    )
  }

  getEmployeeBalances(): TipEmployeeBalance[] {
    return this._rawQuery<TipEmployeeBalance>(
      `
      SELECT
        employee_name,
        COALESCE(SUM(amount), 0) as total_amount,
        COALESCE(SUM(paid_amount), 0) as paid_amount,
        COALESCE(SUM(MAX(amount - paid_amount, 0)), 0) as remaining_amount,
        SUM(CASE WHEN (amount - paid_amount) > 0.001 THEN 1 ELSE 0 END) as unpaid_count,
        MIN(CASE WHEN (amount - paid_amount) > 0.001 THEN created_at ELSE NULL END) as oldest_created_at
      FROM tips
      GROUP BY employee_name
      HAVING SUM(MAX(amount - paid_amount, 0)) > 0.001
      ORDER BY remaining_amount DESC, employee_name ASC
      `
    ).map((row) => ({
      ...row,
      total_amount: Number(row.total_amount ?? 0),
      paid_amount: Number(row.paid_amount ?? 0),
      remaining_amount: Number(row.remaining_amount ?? 0),
      unpaid_count: Number(row.unpaid_count ?? 0)
    }))
  }

  getOutstandingTotal(): number {
    const result = this._rawQueryOne<{ total: number }>(
      `
      SELECT COALESCE(SUM(MAX(amount - paid_amount, 0)), 0) as total
      FROM tips
      `
    )
    return Number(result?.total ?? 0)
  }

  getShiftSummary(shiftId: number): TipShiftSummary {
    const collected = this._rawQueryOne<{
      total: number
      cash: number
      card: number
    }>(
      `
      SELECT
        COALESCE(SUM(amount), 0) as total,
        COALESCE(SUM(CASE WHEN method = 'cash' THEN amount ELSE 0 END), 0) as cash,
        COALESCE(SUM(CASE WHEN method = 'card' THEN amount ELSE 0 END), 0) as card
      FROM tips
      WHERE shift_id = ?
      `,
      [shiftId]
    )

    const payouts = this._rawQueryOne<{
      total: number
      previous: number
    }>(
      `
      SELECT
        COALESCE(SUM(p.amount), 0) as total,
        COALESCE(SUM(CASE WHEN t.shift_id != p.shift_id THEN p.amount ELSE 0 END), 0) as previous
      FROM tip_payouts p
      JOIN tips t ON t.id = p.tip_id
      WHERE p.shift_id = ?
      `,
      [shiftId]
    )

    return {
      shift_id: shiftId,
      collected_total: Number(collected?.total ?? 0),
      collected_cash: Number(collected?.cash ?? 0),
      collected_card: Number(collected?.card ?? 0),
      paid_total: Number(payouts?.total ?? 0),
      paid_from_previous: Number(payouts?.previous ?? 0)
    }
  }
}
