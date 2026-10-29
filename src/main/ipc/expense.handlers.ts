import { ipcMain } from 'electron'
import { expenseService } from '../services/expense.service'
import type { CreateExpenseInput, Expense } from '../../shared/types'

export const registerExpenseHandlers = (): void => {
  ipcMain.handle('expenses:getAll', () => expenseService.getAll())
  ipcMain.handle('expenses:getByShift', (_event, shiftId: number) =>
    expenseService.getByShift(shiftId)
  )
  ipcMain.handle('expenses:getById', (_event, id: number) => expenseService.getById(id))
  ipcMain.handle('expenses:create', (_event, data: CreateExpenseInput) =>
    expenseService.create(data)
  )
  ipcMain.handle('expenses:update', (_event, id: number, data: Partial<Expense>) =>
    expenseService.update(id, data)
  )
  ipcMain.handle('expenses:delete', (_event, id: number) => expenseService.delete(id))
  ipcMain.handle('expenses:getTotalByShift', (_event, shiftId: number) =>
    expenseService.getTotalByShift(shiftId)
  )
}
