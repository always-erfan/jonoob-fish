export interface Customer {
  id?: number
  name: string
  phone?: string | null
  address?: string | null
  notes?: string | null
  credit: number
  active: number
  created_at?: string
  updated_at?: string
}

export type CreateCustomerInput = Omit<Customer, 'id' | 'created_at' | 'updated_at'>
export type UpdateCustomerInput = Partial<Omit<Customer, 'id' | 'created_at' | 'updated_at'>>
