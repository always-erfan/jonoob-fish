import { ipcMain } from 'electron'
import { activityLogService } from '../services/activity-log.service'
import type { CreateActivityLogInput } from '../../shared/types'

export const registerActivityLogHandlers = (): void => {
  ipcMain.handle('activityLogs:getAll', (_event, limit?: number) =>
    activityLogService.getAll(limit)
  )
  ipcMain.handle('activityLogs:getByUser', (_event, userId: number, limit?: number) =>
    activityLogService.getByUser(userId, limit)
  )
  ipcMain.handle('activityLogs:getByShift', (_event, shiftId: number, limit?: number) =>
    activityLogService.getByShift(shiftId, limit)
  )
  ipcMain.handle('activityLogs:log', (_event, data: CreateActivityLogInput) =>
    activityLogService.log(data)
  )
}
