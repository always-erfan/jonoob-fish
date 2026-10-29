import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { Expense, CreateExpenseInput } from '../../shared/types'

export class ExpenseService {
  getAll(): ServiceResult<Expense[]> {
    try {
      const data = models.expense!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByShift(shiftId: number): ServiceResult<Expense[]> {
    try {
      const data = models.expense!.findByShift(shiftId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Expense> {
    try {
      const data = models.expense!.findById(id)
      if (!data) {
        return { success: false, error: 'Expense not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateExpenseInput): ServiceResult<{ id: number }> {
    try {
      const id = models.expense!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: Partial<Expense>): ServiceResult {
    try {
      const existing = models.expense!.findById(id)
      if (!existing) {
        return { success: false, error: 'Expense not found' }
      }
      models.expense!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  delete(id: number): ServiceResult {
    try {
      models.expense!.deleteById(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getTotalByShift(shiftId: number): ServiceResult<{ total: number }> {
    try {
      const total = models.expense!.getTotalByShift(shiftId)
      return { success: true, data: { total } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const expenseService = new ExpenseService()
