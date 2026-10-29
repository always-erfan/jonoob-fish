import { toast } from 'sonner'
import { logger } from '@/utils/logger'

interface BackupInfo {
    filename: string
    filepath: string
    size: number
    created_at: string
}

export const backupService = {
    async create(): Promise<BackupInfo | null> {
        try {
            toast.loading('در حال ایجاد پشتیبان...')
            const result = await window.api.backup.create()
            toast.dismiss()

            if (!result.success) {
                toast.error(result.error || 'خطا در ایجاد پشتیبان')
                return null
            }
            toast.success('پشتیبان با موفقیت ایجاد شد')
            return result.data || null
        } catch (error) {
            toast.dismiss()
            logger.error('Failed to create backup', error)
            toast.error('خطای غیرمنتظره')
            return null
        }
    },

    async list(): Promise<BackupInfo[]> {
        try {
            const result = await window.api.backup.list()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to list backups', error)
            return []
        }
    },

    async restore(filename: string): Promise<boolean> {
        try {
            toast.loading('در حال بازیابی...')
            const result = await window.api.backup.restore(filename)
            toast.dismiss()

            if (!result.success) {
                toast.error(result.error || 'خطا در بازیابی')
                return false
            }
            toast.success('بازیابی با موفقیت انجام شد. برنامه ری‌استارت می‌شود.')
            return true
        } catch (error) {
            toast.dismiss()
            logger.error('Failed to restore backup', error)
            toast.error('خطای غیرمنتظره')
            return false
        }
    }
}