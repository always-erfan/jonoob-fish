import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { ActivityLog, CreateActivityLogInput } from '../../shared/types'

export class ActivityLogService {
  getAll(limit: number = 100): ServiceResult<ActivityLog[]> {
    try {
      const data = models.activityLog!.findAll(limit)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByUser(userId: number, limit: number = 100): ServiceResult<ActivityLog[]> {
    try {
      const data = models.activityLog!.findByUser(userId, limit)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByShift(shiftId: number, limit: number = 100): ServiceResult<ActivityLog[]> {
    try {
      const data = models.activityLog!.findByShift(shiftId, limit)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  log(data: CreateActivityLogInput): ServiceResult<{ id: number }> {
    try {
      const id = models.activityLog!.log(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const activityLogService = new ActivityLogService()
