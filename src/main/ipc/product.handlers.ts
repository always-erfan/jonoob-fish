import { ipcMain } from 'electron'
import { productService } from '../services/product.service'
import type { CreateProductInput, UpdateProductInput } from '../../shared/types'

export const registerProductHandlers = (): void => {
  ipcMain.handle('products:getAll', () => {
    return productService.getAll()
  })

  ipcMain.handle('products:getAllActive', () => {
    return productService.getAllActive()
  })

  ipcMain.handle('products:getById', (_event, id: number) => {
    return productService.getById(id)
  })

  ipcMain.handle('products:getByCategory', (_event, categoryId: number) => {
    return productService.getByCategory(categoryId)
  })

  ipcMain.handle('products:getByBarcode', (_event, barcode: string) => {
    return productService.getByBarcode(barcode)
  })

  ipcMain.handle('products:search', (_event, query: string) => {
    return productService.search(query)
  })

  ipcMain.handle('products:getLowStock', () => {
    return productService.getLowStock()
  })

  ipcMain.handle('products:create', (_event, data: CreateProductInput) => {
    return productService.create(data)
  })

  ipcMain.handle('products:update', (_event, id: number, data: UpdateProductInput) => {
    return productService.update(id, data)
  })

  ipcMain.handle('products:reduceStock', (_event, productId: number, quantity: number) => {
    return productService.reduceStock(productId, quantity)
  })

  ipcMain.handle('products:setStock', (_event, productId: number, newStock: number) => {
    return productService.setStock(productId, newStock)
  })

  ipcMain.handle('products:deactivate', (_event, id: number) => {
    return productService.deactivate(id)
  })

  ipcMain.handle('products:activate', (_event, id: number) => {
    return productService.activate(id)
  })
}
