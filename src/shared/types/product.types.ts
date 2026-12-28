export type ProductUnit = 'kg' | 'gram' | 'piece' | 'package'

export interface Product {
  id?: number
  name: string
  barcode?: string | null
  sku: string
  category_id: number
  unit: ProductUnit
  purchase_price: number
  sale_price: number
  current_stock: number
  min_stock: number
  description?: string | null
  active: number
  created_at?: string
  updated_at?: string
}

export interface CreateProductInput {
  name: string
  barcode?: string | null
  sku?: string
  category_id: number
  unit: ProductUnit
  purchase_price?: number
  sale_price: number
  current_stock?: number
  min_stock?: number
  description?: string | null
  active?: number
}

export type UpdateProductInput = Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>
