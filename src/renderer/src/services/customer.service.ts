import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    Customer,
    CreateCustomerInput,
    UpdateCustomerInput,
    CustomerListParams,
    CustomerListResult
} from 'src/shared/types'

export const customerService = {
    async list(params: CustomerListParams = {}): Promise<CustomerListResult | null> {
        try {
            const result = await window.api.customers.list(params)
            if (!result.success || !result.data) {
                logger.error('Failed to list customers', result.error)
                return null
            }
            return result.data
        } catch (error) {
            logger.error('Failed to list customers', error)
            return null
        }
    },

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

    async update(id: number, data: UpdateCustomerInput): Promise<boolean> {
        try {
            const result = await window.api.customers.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش مشتری')
                return false
            }
            toast.success('مشتری با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error('Failed to update customer', error)
            toast.error('خطای غیرمنتظره در ویرایش مشتری')
            return false
        }
    },

    async delete(id: number): Promise<boolean> {
        try {
            const result = await window.api.customers.deactivate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف مشتری')
                return false
            }
            toast.success('مشتری حذف شد')
            return true
        } catch (error) {
            logger.error('Failed to delete customer', error)
            toast.error('خطای غیرمنتظره در حذف مشتری')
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
    },

    async settleCredit(customerId: number): Promise<boolean> {
        try {
            const result = await window.api.customers.settleCredit(customerId)
            if (!result.success) {
                toast.error(result.error || 'خطا در تسویه بدهی')
                return false
            }
            toast.success('بدهی با موفقیت تسویه شد')
            return true
        } catch (error) {
            logger.error('Failed to settle credit', error)
            toast.error('خطای غیرمنتظره در تسویه بدهی')
            return false
        }
    },
    async getById(id: number): Promise<Customer | null> {
        try {
            const result = await window.api.customers.getById(id)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error(`Failed to fetch customer by id: ${id}`, error)
            return null
        }
    },
}