import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { InventoryMovement, CreateInventoryMovementInput } from '../../shared/types'

export class InventoryMovementService {
  getAll(): ServiceResult<InventoryMovement[]> {
    try {
      const data = models.inventoryMovement!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByProduct(productId: number): ServiceResult<InventoryMovement[]> {
    try {
      const data = models.inventoryMovement!.findByProduct(productId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByType(type: string): ServiceResult<InventoryMovement[]> {
    try {
      const data = models.inventoryMovement!.findByType(type)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateInventoryMovementInput): ServiceResult<{ id: number }> {
    try {
      const id = models.inventoryMovement!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getNetMovement(
    productId: number,
    startDate?: string,
    endDate?: string
  ): ServiceResult<{ net: number }> {
    try {
      const net = models.inventoryMovement!.getNetMovement(productId, startDate, endDate)
      return { success: true, data: { net } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getProductMovementsSummary(productId: number): ServiceResult<{
    total_in: number
    total_out: number
    net: number
  }> {
    try {
      const data = models.inventoryMovement!.getProductMovementsSummary(productId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const inventoryMovementService = new InventoryMovementService()
