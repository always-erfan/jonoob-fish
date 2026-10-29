import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { Shift, OpenShiftInput, CloseShiftInput } from '../../shared/types'

export class ShiftService {
  getAll(): ServiceResult<Shift[]> {
    try {
      const data = models.shift!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Shift> {
    try {
      const data = models.shift!.findById(id)
      if (!data) {
        return { success: false, error: 'Shift not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getOpenShift(): ServiceResult<Shift> {
    try {
      const data = models.shift!.findOpenShift()
      if (!data) {
        return { success: false, error: 'No open shift found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getUserShifts(userId: number): ServiceResult<Shift[]> {
    try {
      const data = models.shift!.findUserShifts(userId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  openShift(data: OpenShiftInput): ServiceResult<{ id: number }> {
    try {
      const existingOpen = models.shift!.findOpenShift()
      if (existingOpen) {
        return { success: false, error: 'A shift is already open' }
      }
      const id = models.shift!.openShift(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  closeShift(shiftId: number, data: CloseShiftInput): ServiceResult {
    try {
      const existing = models.shift!.findById(shiftId)
      if (!existing) {
        return { success: false, error: 'Shift not found' }
      }
      if (existing.status === 'closed') {
        return { success: false, error: 'Shift is already closed' }
      }
      models.shift!.closeShift(shiftId, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const shiftService = new ShiftService()
