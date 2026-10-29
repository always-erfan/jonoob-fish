export type UserRole = 'admin' | 'manager' | 'cashier' | 'warehouse'

export interface User {
  id?: number
  username: string
  password_hash: string
  full_name: string
  role: UserRole
  active: number
  created_at?: string
  updated_at?: string
}

export type CreateUserInput = Omit<User, 'id' | 'created_at' | 'updated_at'>
export type UpdateUserInput = Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>>
