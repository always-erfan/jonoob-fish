import { ipcMain } from 'electron'
import { inventoryMovementService } from '../services/inventory-movement.service'

export const registerInventoryMovementHandlers = (): void => {
  ipcMain.handle('inventoryMovements:getAll', () => inventoryMovementService.getAll())
  ipcMain.handle('inventoryMovements:getByProduct', (_event, productId: number) =>
    inventoryMovementService.getByProduct(productId)
  )
  ipcMain.handle('inventoryMovements:getByType', (_event, type: string) =>
    inventoryMovementService.getByType(type)
  )
  ipcMain.handle(
    'inventoryMovements:getNetMovement',
    (_event, productId: number, startDate?: string, endDate?: string) =>
      inventoryMovementService.getNetMovement(productId, startDate, endDate)
  )
  ipcMain.handle('inventoryMovements:getProductMovementsSummary', (_event, productId: number) =>
    inventoryMovementService.getProductMovementsSummary(productId)
  )
}
