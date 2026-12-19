import { ipcMain } from 'electron'
import { customerService } from '../services/customer.service'
import type { CreateCustomerInput, UpdateCustomerInput, CustomerListParams } from '../../shared/types'

export const registerCustomerHandlers = (): void => {
  ipcMain.handle('customers:getAll', () => customerService.getAll())
  ipcMain.handle('customers:list', (_event, params: CustomerListParams = {}) =>
    customerService.getPaginated(params)
  )
  ipcMain.handle('customers:getAllActive', () => customerService.getAllActive())
  ipcMain.handle('customers:getById', (_event, id: number) => customerService.getById(id))
  ipcMain.handle('customers:getByPhone', (_event, phone: string) =>
    customerService.getByPhone(phone)
  )
  ipcMain.handle('customers:search', (_event, query: string) => customerService.search(query))
  ipcMain.handle('customers:getDebtors', () => customerService.getDebtors())
  ipcMain.handle('customers:create', (_event, data: CreateCustomerInput) =>
    customerService.create(data)
  )
  ipcMain.handle('customers:update', (_event, id: number, data: UpdateCustomerInput) =>
    customerService.update(id, data)
  )
  ipcMain.handle('customers:updateCredit', (_event, customerId: number, amount: number) =>
    customerService.updateCredit(customerId, amount)
  )
  ipcMain.handle('customers:settleCredit', (_event, customerId: number) =>
    customerService.settleCredit(customerId)
  )
  ipcMain.handle('customers:deactivate', (_event, id: number) => customerService.deactivate(id))
  ipcMain.handle('customers:activate', (_event, id: number) => customerService.activate(id))
}
