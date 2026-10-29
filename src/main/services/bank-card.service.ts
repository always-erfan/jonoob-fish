import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { BankCard, CreateBankCardInput, UpdateBankCardInput } from '../../shared/types'

export class BankCardService {
  getAll(): ServiceResult<BankCard[]> {
    try {
      const data = models.bankCard!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAllActive(): ServiceResult<BankCard[]> {
    try {
      const data = models.bankCard!.findAllActive()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<BankCard> {
    try {
      const data = models.bankCard!.findById(id)
      if (!data) {
        return { success: false, error: 'Bank card not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateBankCardInput): ServiceResult<{ id: number }> {
    try {
      const existing = models.bankCard!.findByCardNumber(data.card_number)
      if (existing) {
        return { success: false, error: 'Card number already exists' }
      }
      const id = models.bankCard!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: UpdateBankCardInput): ServiceResult {
    try {
      const existing = models.bankCard!.findById(id)
      if (!existing) {
        return { success: false, error: 'Bank card not found' }
      }
      models.bankCard!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deactivate(id: number): ServiceResult {
    try {
      models.bankCard!.deactivate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  activate(id: number): ServiceResult {
    try {
      models.bankCard!.activate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const bankCardService = new BankCardService()
