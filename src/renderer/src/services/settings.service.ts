import { toast } from 'sonner'
import { logger } from '@/utils/logger'

interface StoreSettings {
    store_name: string
    store_address: string
    store_phone: string
    receipt_header: string
    receipt_footer: string
    currency: string
    tax_rate: number
}

export const settingsService = {
    async getStoreSettings(): Promise<StoreSettings | null> {
        try {
            const result = await window.api.settings.getStoreSettings()
            if (!result.success) throw new Error(result.error)
            return result.data || null
        } catch (error) {
            logger.error('Failed to fetch store settings', error)
            return null
        }
    },

    async setStoreSettings(data: Partial<StoreSettings>): Promise<boolean> {
        try {
            const result = await window.api.settings.setStoreSettings(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ذخیره تنظیمات')
                return false
            }
            toast.success('تنظیمات با موفقیت ذخیره شد')
            return true
        } catch (error) {
            logger.error('Failed to save store settings', error)
            return false
        }
    }
}