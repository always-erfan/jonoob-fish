import { models } from '../database'
import type { Product, CreateProductInput, UpdateProductInput } from '../../shared/types'

export interface ServiceResult<T = void> {
  success: boolean
  data?: T
  error?: string
}

export class ProductService {
  getAll(): ServiceResult<Product[]> {
    try {
      const data = models.product!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAllActive(): ServiceResult<Product[]> {
    try {
      const data = models.product!.findAllActive()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Product> {
    try {
      const data = models.product!.findById(id)
      if (!data) {
        return { success: false, error: 'Product not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByCategory(categoryId: number): ServiceResult<Product[]> {
    try {
      const data = models.product!.findByCategory(categoryId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByBarcode(barcode: string): ServiceResult<Product> {
    try {
      const data = models.product!.findByBarcode(barcode)
      if (!data) {
        return { success: false, error: 'Product not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  search(query: string): ServiceResult<Product[]> {
    try {
      const data = models.product!.search(query)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getLowStock(): ServiceResult<Product[]> {
    try {
      const data = models.product!.findLowStock()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateProductInput): ServiceResult<{ id: number }> {
    try {
      const sku = data.sku?.trim()
      if (sku) {
        const existingBySku = models.product!.findBySku(sku)
        if (existingBySku) {
          return { success: false, error: 'SKU already exists' }
        }
      }

      if (data.barcode) {
        const existingByBarcode = models.product!.findByBarcode(data.barcode)
        if (existingByBarcode) {
          return { success: false, error: 'Barcode already exists' }
        }
      }

      const id = models.product!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: UpdateProductInput): ServiceResult {
    try {
      const existing = models.product!.findById(id)
      if (!existing) {
        return { success: false, error: 'Product not found' }
      }

      if (data.sku && data.sku !== existing.sku) {
        const existingBySku = models.product!.findBySku(data.sku)
        if (existingBySku) {
          return { success: false, error: 'SKU already exists' }
        }
      }

      models.product!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  reduceStock(productId: number, quantity: number): ServiceResult {
    try {
      const existing = models.product!.findById(productId)
      if (!existing) {
        return { success: false, error: 'Product not found' }
      }

      const result = models.product!.reduceStock(productId, quantity)
      if (!result) {
        return { success: false, error: 'Insufficient stock' }
      }

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  setStock(productId: number, newStock: number): ServiceResult {
    try {
      const existing = models.product!.findById(productId)
      if (!existing) {
        return { success: false, error: 'Product not found' }
      }

      models.product!.setStock(productId, newStock)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deactivate(id: number): ServiceResult {
    try {
      const existing = models.product!.findById(id)
      if (!existing) {
        return { success: false, error: 'Product not found' }
      }

      models.product!.deactivate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  activate(id: number): ServiceResult {
    try {
      const existing = models.product!.findById(id)
      if (!existing) {
        return { success: false, error: 'Product not found' }
      }

      models.product!.activate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const productService = new ProductService()
