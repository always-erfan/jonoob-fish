import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '../../shared/types'

export class CategoryService {
  getAll(): ServiceResult<Category[]> {
    try {
      const data = models.category!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAllActive(): ServiceResult<Category[]> {
    try {
      const data = models.category!.findAllActive()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Category> {
    try {
      const data = models.category!.findById(id)
      if (!data) {
        return { success: false, error: 'Category not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateCategoryInput): ServiceResult<{ id: number }> {
    try {
      const id = models.category!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: UpdateCategoryInput): ServiceResult {
    try {
      const existing = models.category!.findById(id)
      if (!existing) {
        return { success: false, error: 'Category not found' }
      }
      models.category!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deactivate(id: number): ServiceResult {
    try {
      models.category!.deactivate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  activate(id: number): ServiceResult {
    try {
      models.category!.activate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const categoryService = new CategoryService()
