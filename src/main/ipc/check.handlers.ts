import { ipcMain } from 'electron'
import { checkService } from '../services/check.service'
import type {
  CheckListParams,
  CreateCheckInput,
  UpdateCheckInput
} from '../../shared/types'

export const registerCheckHandlers = (): void => {
  ipcMain.handle('checks:list', (_event, params: CheckListParams = {}) =>
    checkService.list(params)
  )
  ipcMain.handle('checks:getSummary', () => checkService.getSummary())
  ipcMain.handle('checks:getById', (_event, id: number) => checkService.getById(id))
  ipcMain.handle('checks:create', (_event, data: CreateCheckInput) => checkService.create(data))
  ipcMain.handle('checks:update', (_event, id: number, data: UpdateCheckInput) =>
    checkService.update(id, data)
  )
  ipcMain.handle('checks:delete', (_event, id: number) => checkService.delete(id))
  ipcMain.handle('checks:clear', (_event, id: number, shiftId?: number) =>
    checkService.markCleared(id, shiftId)
  )
  ipcMain.handle('checks:markBounced', (_event, id: number, note?: string) =>
    checkService.markBounced(id, note)
  )
  ipcMain.handle('checks:markPending', (_event, id: number) => checkService.markPending(id))
}
