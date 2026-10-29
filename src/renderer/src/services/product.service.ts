import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import { CreateProductInput, Product } from 'src/shared/types'

export const productService = {
    async getAll(): Promise<Product[]> {
        try {
            const result = await window.api.products.getAll()
            if (!result.success) {
                throw new Error(result.error)
            }
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch products', error)
            toast.error('خطا در دریافت لیست محصولات')
            return []
        }
    },

    async create(data: CreateProductInput): Promise<boolean> {
        try {
            const result = await window.api.products.create(data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ساخت محصول')
                return false
            }
            toast.success('محصول با موفقیت ایجاد شد')
            return true
        } catch (error) {
            logger.error('Failed to create product', error)
            toast.error('خطای غیرمنتظره در ساخت محصول')
            return false
        }
    }

}