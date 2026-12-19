import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  Shift,
  ShiftListParams,
  ShiftListResult,
  ShiftDetail,
  ShiftDetailInvoice,
  ShiftDetailActivityLog,
  OpenShiftInput,
  CloseShiftInput
} from '../../shared/types'
import { reportService } from './report.service'

export class ShiftService {
  getAll(): ServiceResult<Shift[]> {
    try {
      const data = models.shift!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getPaginated(params: ShiftListParams = {}): ServiceResult<ShiftListResult> {
    try {
      const result = models.shift!.findPaginated(params)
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

  getDetails(shiftId: number): ServiceResult<ShiftDetail> {
    try {
      const shift = models.shift!.findById(shiftId)
      if (!shift) {
        return { success: false, error: 'Shift not found' }
      }

      const reportResult = reportService.generateShiftReport({
        shift_id: shiftId,
        actual_cash: shift.closing_cash ?? undefined
      })
      const report = reportResult.success ? reportResult.data ?? null : null

      const bankCards = models.bankCard!.findAll()
      const bankCardNames = new Map(bankCards.map(card => [card.id!, card.bank_name]))
      const users = models.user!.findAll()
      const userNames = new Map(users.map(user => [user.id!, user.full_name]))
      const customerNameCache = new Map<number, string | null>()

      const invoices: ShiftDetailInvoice[] = models.invoice!.findByShift(shiftId).map(invoice => {
        let customerName: string | null = null
        if (invoice.customer_id) {
          if (!customerNameCache.has(invoice.customer_id)) {
            customerNameCache.set(
              invoice.customer_id,
              models.customer!.findById(invoice.customer_id)?.name ?? null
            )
          }
          customerName = customerNameCache.get(invoice.customer_id) ?? null
        }

        const items = models.invoiceItem!.findByInvoice(invoice.id!)
        const payments = models.payment!.findByInvoice(invoice.id!).map(payment => ({
          ...payment,
          bank_card_name: payment.bank_card_id
            ? bankCardNames.get(payment.bank_card_id) ?? null
            : null
        }))

        return {
          ...invoice,
          customer_name: customerName,
          items,
          payments
        }
      })

      const expenses = models.expense!.findByShift(shiftId)
      const activity_logs: ShiftDetailActivityLog[] = models
        .activityLog!.findByShift(shiftId, 1000)
        .map(log => ({
          ...log,
          user_name: log.user_id ? userNames.get(log.user_id) ?? null : null
        }))

      return {
        success: true,
        data: {
          shift,
          report,
          invoices,
          expenses,
          activity_logs
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Shift> {
    try {
      const data = models.shift!.findById(id)
      if (!data) {
        return { success: false, error: 'Shift not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getOpenShift(): ServiceResult<Shift> {
    try {
      const data = models.shift!.findOpenShift()
      if (!data) {
        return { success: false, error: 'No open shift found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getUserShifts(userId: number): ServiceResult<Shift[]> {
    try {
      const data = models.shift!.findUserShifts(userId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  openShift(data: OpenShiftInput): ServiceResult<{ id: number }> {
    try {
      const existingOpen = models.shift!.findOpenShift()
      if (existingOpen) {
        return { success: false, error: 'A shift is already open' }
      }
      const id = models.shift!.openShift(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  closeShift(shiftId: number, data: CloseShiftInput): ServiceResult {
    try {
      const existing = models.shift!.findById(shiftId)
      if (!existing) {
        return { success: false, error: 'Shift not found' }
      }
      if (existing.status === 'closed') {
        return { success: false, error: 'Shift is already closed' }
      }
      models.shift!.closeShift(shiftId, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const shiftService = new ShiftService()
