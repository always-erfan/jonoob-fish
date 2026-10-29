import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { Customer, CreateCustomerInput } from 'src/shared/types'

export const customerService = {
    async getAll(): Promise<Customer[]> {
        try {
            const result = await window.api.customers.getAll()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch customers', error)
            toast.error('خطا در دریافت مشتریان')
            return []
        }
    },

    async search(query: string): Promise<Customer[]> {
        try {
            const result = await window.api.customers.search(query)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to search customers', error)
            return []
        }
    },

    async create(data: CreateCustomerInput): Promise<boolean> {
        try {
            const result = await window.api.customers.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ساخت مشتری')
                return false
            }
            toast.success('مشتری با موفقیت ثبت شد')
            return true
        } catch (error) {
            logger.error('Failed to create customer', error)
            return false
        }
    },

    async updateCredit(customerId: number, amount: number): Promise<boolean> {
        try {
            const result = await window.api.customers.updateCredit(customerId, amount)
            if (!result.success) {
                toast.error(result.error || 'خطا در ثبت بدهی')
                return false
            }
            toast.success('مانده حساب به‌روزرسانی شد')
            return true
        } catch (error) {
            logger.error('Failed to update credit', error)
            return false
        }
    }
}