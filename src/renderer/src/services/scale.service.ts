import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { ScaleConfig, ScaleStatus, ScaleWeightData } from 'src/shared/types'

export const scaleService = {
    async connect(): Promise<boolean> {
        try {
            const result = await window.api.scale.connect()
            if (!result.success) {
                toast.error(result.error || 'خطا در اتصال به ترازو')
                return false
            }
            toast.success('ترازو متصل شد')
            return true
        } catch (error) {
            logger.error('Failed to connect scale', error)
            return false
        }
    },

    async disconnect(): Promise<boolean> {
        try {
            const result = await window.api.scale.disconnect()
            if (!result.success) return false
            toast.info('ترازو قطع شد')
            return true
        } catch (error) {
            logger.error('Failed to disconnect scale', error)
            return false
        }
    },

    async getStatus(): Promise<ScaleStatus | null> {
        try {
            const result = await window.api.scale.getStatus()
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error('Failed to get scale status', error)
            return null
        }
    },

    async setConfig(config: ScaleConfig): Promise<boolean> {
        try {
            const result = await window.api.scale.setConfig(config)
            return result.success
        } catch (error) {
            logger.error('Failed to set scale config', error)
            return false
        }
    },

    onWeightChange(callback: (data: ScaleWeightData) => void) {
        window.api.scale.onWeightChange(callback)
    },

    onStatusChange(callback: (status: ScaleStatus) => void) {
        window.api.scale.onStatusChange(callback)
    },

    removeAllListeners() {
        window.api.scale.removeAllListeners()
    },

    // Simulator methods for testing
    async simulatorSetWeight(weight: number) {
        await window.api.scale.simulatorSetWeight(weight)
    },

    async simulatorUnstable() {
        await window.api.scale.simulatorUnstable()
    }
}