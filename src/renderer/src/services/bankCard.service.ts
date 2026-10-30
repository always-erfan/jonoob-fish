import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { BankCard, CreateBankCardInput, UpdateBankCardInput } from 'src/shared/types'

export const bankCardService = {
    async getAll(): Promise<BankCard[]> {
        try {
            const result = await window.api.bankCards.getAll()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch all bank cards', error)
            toast.error('خطا در دریافت کارت‌های بانکی')
            return []
        }
    },

    async getAllActive(): Promise<BankCard[]> {
        try {
            const result = await window.api.bankCards.getAllActive()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch active bank cards', error)
            return []
        }
    },

    async getById(id: number): Promise<BankCard | null> {
        try {
            const result = await window.api.bankCards.getById(id)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error(`Failed to fetch bank card by id: ${id}`, error)
            return null
        }
    },

    async create(data: CreateBankCardInput): Promise<boolean> {
        try {
            const result = await window.api.bankCards.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ساخت کارت بانکی')
                return false
            }
            toast.success('کارت بانکی با موفقیت اضافه شد')
            return true
        } catch (error) {
            logger.error('Failed to create bank card', error)
            toast.error('خطای غیرمنتظره در ساخت کارت بانکی')
            return false
        }
    },

    async update(id: number, data: UpdateBankCardInput): Promise<boolean> {
        try {
            const result = await window.api.bankCards.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش کارت')
                return false
            }
            toast.success('کارت بانکی با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error(`Failed to update bank card id: ${id}`, error)
            toast.error('خطای غیرمنتظره در ویرایش کارت')
            return false
        }
    },

    async deactivate(id: number): Promise<boolean> {
        try {
            const result = await window.api.bankCards.deactivate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در غیرفعال‌سازی')
                return false
            }
            toast.success('کارت بانکی غیرفعال شد')
            return true
        } catch (error) {
            logger.error(`Failed to deactivate bank card id: ${id}`, error)
            return false
        }
    },

    async activate(id: number): Promise<boolean> {
        try {
            const result = await window.api.bankCards.activate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در فعال‌سازی')
                return false
            }
            toast.success('کارت بانکی فعال شد')
            return true
        } catch (error) {
            logger.error(`Failed to activate bank card id: ${id}`, error)
            return false
        }
    },
}