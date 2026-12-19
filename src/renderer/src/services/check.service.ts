import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    Check,
    CheckListParams,
    CheckListResult,
    CheckSummary,
    CreateCheckInput,
    UpdateCheckInput
} from 'src/shared/types'

export const checkService = {
    async list(params: CheckListParams = {}): Promise<CheckListResult | null> {
        try {
            const result = await window.api.checks.list(params)
            if (!result.success || !result.data) {
                logger.error('Failed to list checks', result.error)
                return null
            }
            return result.data
        } catch (error) {
            logger.error('Failed to list checks', error)
            return null
        }
    },

    async getSummary(): Promise<CheckSummary | null> {
        try {
            const result = await window.api.checks.getSummary()
            if (!result.success || !result.data) return null
            return result.data
        } catch (error) {
            logger.error('Failed to get check summary', error)
            return null
        }
    },

    async create(data: CreateCheckInput): Promise<boolean> {
        try {
            const result = await window.api.checks.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت چک')
                return false
            }
            toast.success('چک با موفقیت ثبت شد')
            return true
        } catch (error) {
            logger.error('Failed to create check', error)
            toast.error('خطای غیرمنتظره در ثبت چک')
            return false
        }
    },

    async update(id: number, data: UpdateCheckInput): Promise<boolean> {
        try {
            const result = await window.api.checks.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش چک')
                return false
            }
            toast.success('چک با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error('Failed to update check', error)
            toast.error('خطای غیرمنتظره در ویرایش چک')
            return false
        }
    },

    async delete(id: number): Promise<boolean> {
        try {
            const result = await window.api.checks.delete(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف چک')
                return false
            }
            toast.success('چک حذف شد')
            return true
        } catch (error) {
            logger.error('Failed to delete check', error)
            toast.error('خطای غیرمنتظره در حذف چک')
            return false
        }
    },

    async clear(id: number, shiftId?: number): Promise<Check | null> {
        try {
            const result = await window.api.checks.clear(id, shiftId)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت وصول چک')
                return null
            }
            toast.success('وصول چک ثبت شد و مبلغ در آورده‌های شیفت لحاظ شد')
            return result.data || null
        } catch (error) {
            logger.error('Failed to clear check', error)
            toast.error('خطای غیرمنتظره در ثبت وصول چک')
            return null
        }
    },

    async markBounced(id: number, note?: string): Promise<boolean> {
        try {
            const result = await window.api.checks.markBounced(id, note)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت چک برگشتی')
                return false
            }
            toast.success('چک به عنوان برگشتی ثبت شد')
            return true
        } catch (error) {
            logger.error('Failed to mark check bounced', error)
            toast.error('خطای غیرمنتظره در ثبت چک برگشتی')
            return false
        }
    },

    async markPending(id: number): Promise<boolean> {
        try {
            const result = await window.api.checks.markPending(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در تغییر وضعیت چک')
                return false
            }
            toast.success('وضعیت چک به در انتظار وصول تغییر یافت')
            return true
        } catch (error) {
            logger.error('Failed to reset check status', error)
            toast.error('خطای غیرمنتظره در تغییر وضعیت چک')
            return false
        }
    }
}
