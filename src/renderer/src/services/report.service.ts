import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { ShiftReport, GenerateShiftReportInput } from 'src/shared/types'

export const reportService = {
    async generateShiftReport(input: GenerateShiftReportInput): Promise<ShiftReport | null> {
        try {
            const result = await window.api.reports.generateShiftReport(input)
            if (!result.success) {
                toast.error(result.error || 'خطا در تولید گزارش')
                return null
            }
            return result.data || null
        } catch (error) {
            logger.error('Failed to generate shift report', error)
            toast.error('خطای غیرمنتظره در تولید گزارش')
            return null
        }
    },

    async getDailySummary(date: string) {
        try {
            const result = await window.api.reports.getDailySummary(date)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error('Failed to get daily summary', error)
            return null
        }
    },

    async getSalesByDateRange(startDate: string, endDate: string) {
        try {
            const result = await window.api.reports.getSalesByDateRange(startDate, endDate)
            if (!result.success) return []
            return result.data || []
        } catch (error) {
            logger.error('Failed to get sales by date range', error)
            return []
        }
    },

    async getTopSellingProducts(startDate?: string, endDate?: string, limit?: number) {
        try {
            const result = await window.api.reports.getTopSellingProducts(startDate, endDate, limit)
            if (!result.success) return []
            return result.data || []
        } catch (error) {
            logger.error('Failed to get top selling products', error)
            return []
        }
    },

    async exportShiftReportPdf(defaultFileName: string): Promise<string | null> {
        try {
            if (typeof document !== 'undefined' && document.fonts?.ready) {
                await document.fonts.ready
            }
            const result = await window.api.reports.exportShiftReportPdf(defaultFileName)
            if (!result.success) {
                if (result.error !== 'CANCELLED') {
                    toast.error(result.error || 'خطا در ذخیره خروجی PDF')
                }
                return null
            }
            return result.data?.filepath ?? null
        } catch (error) {
            logger.error('Failed to export shift report PDF', error)
            toast.error('خطای غیرمنتظره در ذخیره خروجی PDF')
            return null
        }
    },
}