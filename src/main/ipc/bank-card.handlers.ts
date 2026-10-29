import { ipcMain } from 'electron'
import { bankCardService } from '../services/bank-card.service'
import type { CreateBankCardInput, UpdateBankCardInput } from '../../shared/types'

export const registerBankCardHandlers = (): void => {
  ipcMain.handle('bankCards:getAll', () => bankCardService.getAll())
  ipcMain.handle('bankCards:getAllActive', () => bankCardService.getAllActive())
  ipcMain.handle('bankCards:getById', (_event, id: number) => bankCardService.getById(id))
  ipcMain.handle('bankCards:create', (_event, data: CreateBankCardInput) =>
    bankCardService.create(data)
  )
  ipcMain.handle('bankCards:update', (_event, id: number, data: UpdateBankCardInput) =>
    bankCardService.update(id, data)
  )
  ipcMain.handle('bankCards:deactivate', (_event, id: number) => bankCardService.deactivate(id))
  ipcMain.handle('bankCards:activate', (_event, id: number) => bankCardService.activate(id))
}
