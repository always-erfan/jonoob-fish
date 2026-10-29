export interface ActivityLog {
  id?: number
  user_id: number
  shift_id?: number | null
  action: string
  entity_type?: string | null
  entity_id?: number | null
  details?: string | null
  created_at?: string
}

export type CreateActivityLogInput = Omit<ActivityLog, 'id' | 'created_at'>
