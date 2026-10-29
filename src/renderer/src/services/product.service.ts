import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
    Product,
    CreateProductInput,
    UpdateProductInput
} from 'src/shared/types'

export const productService = {
    async getAll(): Promise<Product[]> {
        try {
            const result = await window.api.products.getAll()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch all products', error)
            toast.error('خطا در دریافت لیست محصولات')
            return []
        }
    },

    async getAllActive(): Promise<Product[]> {
        try {
            const result = await window.api.products.getAllActive()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch active products', error)
            toast.error('خطا در دریافت محصولات فعال')
            return []
        }
    },

    async getById(id: number): Promise<Product | null> {
        try {
            const result = await window.api.products.getById(id)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error(`Failed to fetch product by id: ${id}`, error)
            return null
        }
    },

    async getByBarcode(barcode: string): Promise<Product | null> {
        try {
            const result = await window.api.products.getByBarcode(barcode)
            if (!result.success) return null
            return result.data || null
        } catch (error) {
            logger.error(`Failed to fetch product by barcode: ${barcode}`, error)
            return null
        }
    },

    async search(query: string): Promise<Product[]> {
        try {
            const result = await window.api.products.search(query)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error(`Failed to search products with query: ${query}`, error)
            return []
        }
    },

    async getLowStock(): Promise<Product[]> {
        try {
            const result = await window.api.products.getLowStock()
            if (!result.success) throw new Error(result.error)
            return result.data || []
        } catch (error) {
            logger.error('Failed to fetch low stock products', error)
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
    },

    async update(id: number, data: UpdateProductInput): Promise<boolean> {
        try {
            const result = await window.api.products.update(id, data)
            if (!result.success) {
                toast.error(result.error || 'خطا در ویرایش محصول')
                return false
            }
            toast.success('محصول با موفقیت ویرایش شد')
            return true
        } catch (error) {
            logger.error(`Failed to update product id: ${id}`, error)
            toast.error('خطای غیرمنتظره در ویرایش محصول')
            return false
        }
    },

    async reduceStock(productId: number, quantity: number): Promise<boolean> {
        try {
            const result = await window.api.products.reduceStock(productId, quantity)
            if (!result.success) {
                toast.error(result.error || 'موجودی کافی نیست')
                return false
            }
            return true
        } catch (error) {
            logger.error(`Failed to reduce stock for product id: ${productId}`, error)
            toast.error('خطا در کاهش موجودی')
            return false
        }
    },

    async setStock(productId: number, newStock: number): Promise<boolean> {
        try {
            const result = await window.api.products.setStock(productId, newStock)
            if (!result.success) {
                toast.error(result.error || 'خطا در تنظیم موجودی')
                return false
            }
            toast.success('موجودی با موفقیت به‌روزرسانی شد')
            return true
        } catch (error) {
            logger.error(`Failed to set stock for product id: ${productId}`, error)
            toast.error('خطای غیرمنتظره در تنظیم موجودی')
            return false
        }
    },

    async deactivate(id: number): Promise<boolean> {
        try {
            const result = await window.api.products.deactivate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در غیرفعال‌سازی')
                return false
            }
            toast.success('محصول غیرفعال شد')
            return true
        } catch (error) {
            logger.error(`Failed to deactivate product id: ${id}`, error)
            return false
        }
    },

    async activate(id: number): Promise<boolean> {
        try {
            const result = await window.api.products.activate(id)
            if (!result.success) {
                toast.error(result.error || 'خطا در فعال‌سازی')
                return false
            }
            toast.success('محصول فعال شد')
            return true
        } catch (error) {
            logger.error(`Failed to activate product id: ${id}`, error)
            return false
        }
    }
}