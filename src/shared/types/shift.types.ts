export type ShiftType = 'morning' | 'evening'
export type ShiftStatus = 'open' | 'closed'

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
