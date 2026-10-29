export interface Expense {
  id?: number
  shift_id: number
  amount: number
  category?: string | null
  description: string
  user_id?: number | null
  created_at?: string
}

export type CreateExpenseInput = Omit<Expense, 'id' | 'created_at'>
