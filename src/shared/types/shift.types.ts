export type ShiftType = 'morning' | 'evening'
export type ShiftStatus = 'open' | 'closed'

export type ShiftSortField =
  | 'id'
  | 'type'
  | 'status'
  | 'start_time'
  | 'end_time'
  | 'opening_cash'
  | 'closing_cash'
  | 'expected_cash'
  | 'difference'

export type ShiftSortOrder = 'asc' | 'desc'

export interface ShiftListParams {
  page?: number
  pageSize?: number
  sortBy?: ShiftSortField
  sortOrder?: ShiftSortOrder
}

export interface ShiftListResult {
  items: Shift[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface Shift {
  id?: number
  user_id: number
  type: ShiftType
  start_time: string
  end_time?: string | null
  opening_cash: number
  closing_cash?: number | null
  expected_cash?: number | null
  status: ShiftStatus
  created_at?: string
  updated_at?: string
}

export type OpenShiftInput = {
  user_id: number
  type: ShiftType
  opening_cash?: number
}

export type CloseShiftInput = {
  closing_cash: number
  expected_cash: number
}
