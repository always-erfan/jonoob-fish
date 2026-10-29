import { ipcMain } from 'electron'
import { userService } from '../services/user.service'
import type { CreateUserInput, UpdateUserInput } from '../../shared/types'

export const registerUserHandlers = (): void => {
  ipcMain.handle('users:getAll', () => userService.getAll())
  ipcMain.handle('users:getAllActive', () => userService.getAllActive())
  ipcMain.handle('users:getById', (_event, id: number) => userService.getById(id))
  ipcMain.handle('users:create', (_event, data: CreateUserInput) => userService.create(data))
  ipcMain.handle('users:update', (_event, id: number, data: UpdateUserInput) =>
    userService.update(id, data)
  )
  ipcMain.handle('users:updatePassword', (_event, id: number, newPasswordHash: string) =>
    userService.updatePassword(id, newPasswordHash)
  )
  ipcMain.handle('users:deactivate', (_event, id: number) => userService.deactivate(id))
  ipcMain.handle('users:activate', (_event, id: number) => userService.activate(id))
}
