import { ipcMain } from 'electron'
import { tipService } from '../services/tip.service'
import type { CreateTipInput, SettleTipInput } from '../../shared/types'

export const registerTipHandlers = (): void => {
  ipcMain.handle('tips:create', (_event, data: CreateTipInput) => tipService.createTip(data))
  ipcMain.handle('tips:settle', (_event, data: SettleTipInput) => tipService.settleTips(data))
  ipcMain.handle('tips:getOverview', (_event, shiftId?: number) => tipService.getOverview(shiftId))
  ipcMain.handle('tips:getByShift', (_event, shiftId: number) => tipService.getByShift(shiftId))
  ipcMain.handle('tips:getAll', () => tipService.getAll())
}
