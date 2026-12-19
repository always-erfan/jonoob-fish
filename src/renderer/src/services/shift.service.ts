import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    Shift,
    ShiftListParams,
    ShiftListResult,
    ShiftDetail,
    OpenShiftInput,
    CloseShiftInput
} from 'src/shared/types'

export const shiftService = {
    async list(params: ShiftListParams = {}): Promise<ShiftListResult | null> {
        try {
            const result = await window.api.shifts.list(params)
            if (!result.success || !result.data) {
                logger.error('Failed to list shifts', result.error)
                return null
            }
            return result.data
        } catch (error) {
            logger.error('Failed to list shifts', error)
            return null
        }
    },

    async getDetails(id: number): Promise<ShiftDetail | null> {
        try {
            const result = await window.api.shifts.getDetails(id)
            if (!result.success || !result.data) {
                logger.error('Failed to get shift details', result.error)
                return null
            }
            return result.data
        } catch (error) {
            logger.error('Failed to get shift details', error)
            return null
        }
    },

    async getOpenShift(): Promise<Shift | null> {
        try {
            const result = await window.api.shifts.getOpenShift()
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error('Failed to get open shift', error)
            return null
        }
    },

    async open(data: OpenShiftInput): Promise<boolean> {
        try {
            const result = await window.api.shifts.open(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در باز کردن شیفت')
                return false
            }
            toast.success('شیفت با موفقیت باز شد')
            return true
        } catch (error) {
            logger.error('Failed to open shift', error)
            toast.error('خطای غیرمنتظره')
            return false
        }
    },

    async close(shiftId: number, data: CloseShiftInput): Promise<boolean> {
        try {
            const result = await window.api.shifts.close(shiftId, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در بستن شیفت')
                return false
            }
            toast.success('شیفت با موفقیت بسته و گزارش تهیه شد')
            return true
        } catch (error) {
            logger.error('Failed to close shift', error)
            toast.error('خطای غیرمنتظره')
            return false
        }
    }
}