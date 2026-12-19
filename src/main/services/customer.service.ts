import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  Customer,
  CustomerListParams,
  CustomerListResult,
  CreateCustomerInput,
  UpdateCustomerInput
} from '../../shared/types'

export class CustomerService {
  getAll(): ServiceResult<Customer[]> {
    try {
      const data = models.customer!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAllActive(): ServiceResult<Customer[]> {
    try {
      const data = models.customer!.findAllActive()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getPaginated(params: CustomerListParams = {}): ServiceResult<CustomerListResult> {
    try {
      const result = models.customer!.findPaginated(params)
      return {
        success: true,
        data: {
          ...result,
          totalPages: Math.max(1, Math.ceil(result.total / result.pageSize))
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Customer> {
    try {
      const data = models.customer!.findById(id)
      if (!data) {
        return { success: false, error: 'Customer not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByPhone(phone: string): ServiceResult<Customer> {
    try {
      const data = models.customer!.findByPhone(phone)
      if (!data) {
        return { success: false, error: 'Customer not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  search(query: string): ServiceResult<Customer[]> {
    try {
      const data = models.customer!.search(query)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getDebtors(): ServiceResult<Customer[]> {
    try {
      const data = models.customer!.findDebtors()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateCustomerInput): ServiceResult<{ id: number }> {
    try {
      const id = models.customer!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: UpdateCustomerInput): ServiceResult {
    try {
      const existing = models.customer!.findById(id)
      if (!existing) {
        return { success: false, error: 'Customer not found' }
      }
      models.customer!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  updateCredit(customerId: number, amount: number): ServiceResult {
    try {
      const existing = models.customer!.findById(customerId)
      if (!existing) {
        return { success: false, error: 'Customer not found' }
      }
      models.customer!.updateCredit(customerId, amount)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  settleCredit(customerId: number): ServiceResult {
    try {
      const existing = models.customer!.findById(customerId)
      if (!existing) {
        return { success: false, error: 'Customer not found' }
      }
      models.customer!.settleCredit(customerId)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deactivate(id: number): ServiceResult {
    try {
      models.customer!.deactivate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  activate(id: number): ServiceResult {
    try {
      models.customer!.activate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const customerService = new CustomerService()
