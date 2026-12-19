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

export interface CustomerListParams {
  page?: number
  pageSize?: number
  search?: string
}

export interface CustomerListResult {
  items: Customer[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type CreateCustomerInput = Omit<Customer, 'id' | 'created_at' | 'updated_at'>
export type UpdateCustomerInput = Partial<Omit<Customer, 'id' | 'created_at' | 'updated_at'>>
