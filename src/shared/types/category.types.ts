export interface Category {
  id?: number
  name: string
  description?: string | null
  active: number
  created_at?: string
}

export type CreateCategoryInput = Omit<Category, 'id' | 'created_at'>

export type UpdateCategoryInput = Partial<Omit<Category, 'id' | 'created_at'>>
