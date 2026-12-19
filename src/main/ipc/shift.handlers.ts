import { ipcMain } from 'electron'
import { shiftService } from '../services/shift.service'
import type { OpenShiftInput, CloseShiftInput, ShiftListParams } from '../../shared/types'

export const registerShiftHandlers = (): void => {
  ipcMain.handle('shifts:getAll', () => shiftService.getAll())
  ipcMain.handle('shifts:list', (_event, params: ShiftListParams = {}) =>
    shiftService.getPaginated(params)
  )
  ipcMain.handle('shifts:getDetails', (_event, id: number) => shiftService.getDetails(id))
  ipcMain.handle('shifts:getById', (_event, id: number) => shiftService.getById(id))
  ipcMain.handle('shifts:getOpenShift', () => shiftService.getOpenShift())
  ipcMain.handle('shifts:getUserShifts', (_event, userId: number) =>
    shiftService.getUserShifts(userId)
  )
  ipcMain.handle('shifts:open', (_event, data: OpenShiftInput) => shiftService.openShift(data))
  ipcMain.handle('shifts:close', (_event, shiftId: number, data: CloseShiftInput) =>
    shiftService.closeShift(shiftId, data)
  )
}
