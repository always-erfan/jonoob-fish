import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  Check,
  CheckListParams,
  CheckListResult,
  CheckSummary,
  CreateCheckInput,
  UpdateCheckInput
} from '../../shared/types'
import { validateCheckFields } from './check.validation'

export class CheckService {
  list(params: CheckListParams = {}): ServiceResult<CheckListResult> {
    try {
      const result = models.check!.findPaginated(params)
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

  getSummary(): ServiceResult<CheckSummary> {
    try {
      return { success: true, data: models.check!.getSummary() }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Check> {
    try {
      const check = models.check!.findById(id)
      if (!check) return { success: false, error: 'چک یافت نشد' }
      return { success: true, data: check }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(input: CreateCheckInput): ServiceResult<{ id: number }> {
    try {
      if (!models.customer!.findById(input.customer_id)) {
        return { success: false, error: 'مشتری یافت نشد' }
      }

      const validationError = validateCheckFields(input)
      if (validationError) {
        return { success: false, error: validationError }
      }

      const id = models.check!.create({
        ...input,
        check_number: input.check_number.trim(),
        bank_name: input.bank_name?.trim() || null,
        notes: input.notes?.trim() || null
      })
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, input: UpdateCheckInput): ServiceResult<Check> {
    try {
      const existing = models.check!.findById(id)
      if (!existing) return { success: false, error: 'چک یافت نشد' }
      if (existing.status !== 'pending') {
        return { success: false, error: 'فقط چک‌های در انتظار وصول قابل ویرایش هستند' }
      }

      const customerId = input.customer_id ?? existing.customer_id
      if (!models.customer!.findById(customerId)) {
        return { success: false, error: 'مشتری یافت نشد' }
      }

      if (existing.invoice_id || existing.payment_id) {
        if (input.customer_id !== undefined && input.customer_id !== existing.customer_id) {
          return {
            success: false,
            error: 'مشتری چک مرتبط با فاکتور قابل تغییر نیست؛ فاکتور را ویرایش کنید'
          }
        }
        if (input.amount !== undefined && input.amount !== existing.amount) {
          return {
            success: false,
            error: 'مبلغ چک مرتبط با فاکتور قابل تغییر نیست؛ فاکتور را ویرایش کنید'
          }
        }
      }

      const merged = {
        check_number: input.check_number ?? existing.check_number,
        amount: input.amount ?? existing.amount,
        registered_date: input.registered_date ?? existing.registered_date,
        due_date: input.due_date ?? existing.due_date
      }
      const validationError = validateCheckFields(merged)
      if (validationError) {
        return { success: false, error: validationError }
      }

      models.check!.updateById(id, {
        customer_id: customerId,
        check_number: merged.check_number.trim(),
        bank_name:
          input.bank_name !== undefined
            ? input.bank_name?.trim() || null
            : existing.bank_name ?? null,
        amount: merged.amount,
        registered_date: merged.registered_date,
        due_date: merged.due_date,
        notes:
          input.notes !== undefined ? input.notes?.trim() || null : existing.notes ?? null
      })

      const updated = models.check!.findById(id)
      return { success: true, data: updated! }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  delete(id: number): ServiceResult {
    try {
      const existing = models.check!.findById(id)
      if (!existing) return { success: false, error: 'چک یافت نشد' }
      if (existing.status === 'cleared') {
        return { success: false, error: 'چک وصول‌شده قابل حذف نیست' }
      }
      if (existing.invoice_id || existing.payment_id) {
        return {
          success: false,
          error: 'چک مرتبط با فاکتور قابل حذف نیست؛ می‌توانید آن را برگشتی ثبت کنید'
        }
      }
      models.check!.deleteById(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  markCleared(id: number, shiftId?: number): ServiceResult<Check> {
    try {
      const existing = models.check!.findById(id)
      if (!existing) return { success: false, error: 'چک یافت نشد' }
      if (existing.status === 'cleared') {
        return { success: false, error: 'این چک قبلاً وصول شده است' }
      }
      if (existing.status === 'bounced') {
        return { success: false, error: 'چک برگشتی قابل وصول نیست؛ ابتدا آن را به حالت در انتظار برگردانید' }
      }

      const shift = shiftId
        ? models.shift!.findById(shiftId)
        : models.shift!.findOpenShift()
      if (!shift) {
        return { success: false, error: 'برای ثبت وصول چک باید شیفت باز باشد' }
      }
      if (shift.status !== 'open') {
        return { success: false, error: 'شیفت جاری باز نیست' }
      }

      const now = new Date().toISOString()
      models.check!.updateById(id, {
        status: 'cleared',
        cleared_at: now,
        cleared_shift_id: shift.id!
      })

      models.activityLog!.create({
        user_id: shift.user_id,
        shift_id: shift.id!,
        action: 'CLEAR_CHECK',
        entity_type: 'check',
        entity_id: id,
        details: `Check #${existing.check_number} cleared. Amount: ${existing.amount}`
      })

      return { success: true, data: models.check!.findById(id)! }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  markBounced(id: number, note?: string): ServiceResult<Check> {
    try {
      const existing = models.check!.findById(id)
      if (!existing) return { success: false, error: 'چک یافت نشد' }
      if (existing.status === 'cleared') {
        return { success: false, error: 'چک وصول‌شده قابل برگشت نیست؛ ابتدا وضعیت آن را تغییر دهید' }
      }
      if (existing.status === 'bounced') {
        return { success: false, error: 'این چک قبلاً برگشتی ثبت شده است' }
      }

      const notes = note?.trim()
        ? [existing.notes, note.trim()].filter(Boolean).join('\n')
        : existing.notes ?? null

      models.check!.updateById(id, {
        status: 'bounced',
        cleared_at: null,
        cleared_shift_id: null,
        notes
      })

      return { success: true, data: models.check!.findById(id)! }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  markPending(id: number): ServiceResult<Check> {
    try {
      const existing = models.check!.findById(id)
      if (!existing) return { success: false, error: 'چک یافت نشد' }
      if (existing.status === 'pending') {
        return { success: true, data: existing }
      }

      models.check!.updateById(id, {
        status: 'pending',
        cleared_at: null,
        cleared_shift_id: null
      })

      return { success: true, data: models.check!.findById(id)! }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const checkService = new CheckService()
