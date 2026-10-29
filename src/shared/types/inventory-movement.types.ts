export type MovementType = 'purchase' | 'sale' | 'return' | 'waste' | 'adjustment'

export interface InventoryMovement {
  id?: number
  product_id: number
  type: MovementType
  quantity: number
  reason?: string | null
  user_id?: number | null
  created_at?: string
}

export type CreateInventoryMovementInput = Omit<InventoryMovement, 'id' | 'created_at'>
