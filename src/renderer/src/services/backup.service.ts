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
            toast.success('بازیابی با موفقیت انجام شد و اتصال دیتابیس بازنشانی شد')
            return true
        } catch (error) {
            toast.dismiss()
            logger.error('Failed to restore backup', error)
            toast.error('خطای غیرمنتظره')
            return false
        }
    },

    async delete(filename: string): Promise<boolean> {
        try {
            const result = await window.api.backup.delete(filename)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف پشتیبان')
                return false
            }
            toast.success('پشتیبان حذف شد')
            return true
        } catch (error) {
            logger.error('Failed to delete backup', error)
            toast.error('خطای غیرمنتظره در حذف پشتیبان')
            return false
        }
    },

    async download(filename: string): Promise<boolean> {
        try {
            const result = await window.api.backup.download(filename)
            if (!result.success) {
                if (result.error === 'CANCELLED') return false
                toast.error(result.error || 'خطا در دانلود پشتیبان')
                return false
            }
            toast.success(`فایل در ${result.data?.filepath} ذخیره شد`)
            return true
        } catch (error) {
            logger.error('Failed to download backup', error)
            toast.error('خطای غیرمنتظره در دانلود پشتیبان')
            return false
        }
    },

    async getDir(): Promise<string | null> {
        try {
            const result = await window.api.backup.getDir()
            if (!result.success) return null
            return result.data?.path || null
        } catch (error) {
            logger.error('Failed to get backup directory', error)
            return null
        }
    },
}