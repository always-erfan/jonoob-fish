import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { Payment, CreatePaymentInput } from '../../shared/types'

export class PaymentService {
  getAll(): ServiceResult<Payment[]> {
    try {
      const data = models.payment!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByInvoice(invoiceId: number): ServiceResult<Payment[]> {
    try {
      const data = models.payment!.findByInvoice(invoiceId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByCustomer(customerId: number): ServiceResult<Payment[]> {
    try {
      const data = models.payment!.findByCustomer(customerId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByBankCard(bankCardId: number): ServiceResult<Payment[]> {
    try {
      const data = models.payment!.findByBankCard(bankCardId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreatePaymentInput): ServiceResult<{ id: number }> {
    try {
      const id = models.payment!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deleteByInvoice(invoiceId: number): ServiceResult {
    try {
      models.payment!.deleteByInvoice(invoiceId)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getTotalByMethod(
    method: string,
    startDate?: string,
    endDate?: string
  ): ServiceResult<{ total: number }> {
    try {
      const total = models.payment!.getTotalByMethod(method, startDate, endDate)
      return { success: true, data: { total } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getTotalByBankCard(
    bankCardId: number,
    startDate?: string,
    endDate?: string
  ): ServiceResult<{ total: number }> {
    try {
      const total = models.payment!.getTotalByBankCard(bankCardId, startDate, endDate)
      return { success: true, data: { total } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const paymentService = new PaymentService()
