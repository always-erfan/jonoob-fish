import { useState, useEffect, useCallback } from 'react'
import { categoryService } from '@/services/category.service'
import type { Category } from 'src/shared/types'
import { logger } from '@/utils/logger'

export function useCategories() {
    const [categories, setCategories] = useState<Category[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadCategories = useCallback(async () => {
        setIsLoading(true)
        setError(null)

        try {
            const data = await categoryService.getAll()
            setCategories(data)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'خطا در دریافت دسته‌بندی‌ها'
            logger.error('useCategories error:', err)
            setError(message)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadCategories()
    }, [loadCategories])

    const refresh = useCallback(() => {
        loadCategories()
    }, [loadCategories])

    return {
        categories,
        isLoading,
        error,
        refresh,
    }
}