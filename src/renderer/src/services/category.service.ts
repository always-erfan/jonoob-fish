import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { Category, CreateCategoryInput, UpdateCategoryInput } from 'src/shared/types'

export const categoryService = {
    async getAll(): Promise<Category[]> {
        try {
            const result = await window.api.categories.getAll()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch categories', error)
            toast.error('خطا در دریافت دسته‌بندی‌ها')
            return []
        }
    },

    async create(data: CreateCategoryInput): Promise<boolean> {
        try {
            const result = await window.api.categories.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ساخت دسته‌بندی')
                return false
            }
            toast.success('دسته‌بندی با موفقیت ایجاد شد')
            return true
        } catch (error) {
            logger.error('Failed to create category', error)
            toast.error('خطای غیرمنتظره')
            return false
        }
    },

    async update(id: number, data: UpdateCategoryInput): Promise<boolean> {
        try {
            const result = await window.api.categories.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش')
                return false
            }
            toast.success('با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error('Failed to update category', error)
            return false
        }
    },

    async delete(id: number): Promise<boolean> {
        try {
            const result = await window.api.categories.deactivate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در حذف')
                return false
            }
            toast.success('با موفقیت حذف شد')
            return true
        } catch (error) {
            logger.error('Failed to delete category', error)
            return false
        }
    }
}