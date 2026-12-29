import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    CreateTipInput,
    SettleTipInput,
    TipOverview
} from 'src/shared/types'

export const tipService = {
    async getOverview(shiftId?: number): Promise<TipOverview | null> {
        try {
            const result = await window.api.tips.getOverview(shiftId)
            if (!result.success || !result.data) {
                logger.error('Failed to load tips overview', result.error)
                return null
            }
            return result.data
        } catch (error) {
            logger.error('Failed to load tips overview', error)
            toast.error('خطا در دریافت اطلاعات انعام')
            return null
        }
    },

    async create(data: CreateTipInput): Promise<boolean> {
        try {
            const result = await window.api.tips.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت انعام')
                return false
            }
            toast.success(
                data.pay_immediately
                    ? 'انعام ثبت و به کارمند پرداخت شد'
                    : 'انعام ثبت شد و در فهرست پرداخت‌نشده‌ها قرار گرفت'
            )
            return true
        } catch (error) {
            logger.error('Failed to create tip', error)
            toast.error('خطای غیرمنتظره در ثبت انعام')
            return false
        }
    },

    async settle(data: SettleTipInput): Promise<boolean> {
        try {
            const result = await window.api.tips.settle(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در پرداخت انعام')
                return false
            }
            toast.success('پرداخت انعام ثبت شد و در کسورات شیفت لحاظ شد')
            return true
        } catch (error) {
            logger.error('Failed to settle tips', error)
            toast.error('خطای غیرمنتظره در پرداخت انعام')
            return false
        }
    }
}
