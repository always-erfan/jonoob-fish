import { ipcMain } from 'electron'
import { categoryService } from '../services/category.service'
import type { CreateCategoryInput, UpdateCategoryInput } from '../../shared/types'

export const registerCategoryHandlers = (): void => {
  ipcMain.handle('categories:getAll', () => categoryService.getAll())
  ipcMain.handle('categories:getAllActive', () => categoryService.getAllActive())
  ipcMain.handle('categories:getById', (_event, id: number) => categoryService.getById(id))
  ipcMain.handle('categories:create', (_event, data: CreateCategoryInput) =>
    categoryService.create(data)
  )
  ipcMain.handle('categories:update', (_event, id: number, data: UpdateCategoryInput) =>
    categoryService.update(id, data)
  )
  ipcMain.handle('categories:deactivate', (_event, id: number) => categoryService.deactivate(id))
  ipcMain.handle('categories:activate', (_event, id: number) => categoryService.activate(id))
}
