import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { Expense, CreateExpenseInput } from 'src/shared/types'

export const expenseService = {
    async getAll(): Promise<Expense[]> {
        try {
            const result = await window.api.expenses.getAll()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch expenses', error)
            toast.error('خطا در دریافت هزینه‌ها')
            return []
        }
    },

    async getByShift(shiftId: number): Promise<Expense[]> {
        try {
            const result = await window.api.expenses.getByShift(shiftId)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch shift expenses', error)
            return []
        }
    },

    async create(data: CreateExpenseInput): Promise<boolean> {
        try {
            const result = await window.api.expenses.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت هزینه')
                return false
            }
            toast.success('هزینه با موفقیت ثبت شد')
            return true
        } catch (error) {
            logger.error('Failed to create expense', error)
            toast.error('خطای غیرمنتظره در ثبت هزینه')
            return false
        }
    },

    async update(id: number, data: Partial<Expense>): Promise<boolean> {
        try {
            const result = await window.api.expenses.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش هزینه')
                return false
            }
            toast.success('هزینه با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error('Failed to update expense', error)
            return false
        }
    },

    async delete(id: number): Promise<boolean> {
        try {
            const result = await window.api.expenses.delete(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف هزینه')
                return false
            }
            toast.success('هزینه حذف شد')
            return true
        } catch (error) {
            logger.error('Failed to delete expense', error)
            return false
        }
    },

    async getTotalByShift(shiftId: number): Promise<number> {
        try {
            const result = await window.api.expenses.getTotalByShift(shiftId)
            if (!result.success) return 0
            return result.data?.total || 0
        } catch (error) {
            logger.error('Failed to get shift expenses total', error)
            return 0
        }
    },
}