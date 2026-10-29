export interface BankCard {
  id?: number
  bank_name: string
  card_number: string
  holder_name?: string | null
  active: number
  created_at?: string
}

export type CreateBankCardInput = Omit<BankCard, 'id' | 'created_at'>
export type UpdateBankCardInput = Partial<Omit<BankCard, 'id' | 'created_at'>>
