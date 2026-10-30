import { useState, useEffect, useCallback } from 'react'
import { productService } from '@/services/product.service'
import type { Product } from 'src/shared/types'
import { logger } from '@/utils/logger'

interface UseProductsOptions {
    activeOnly?: boolean
    categoryFilter?: number | null
}

export function useProducts(options: UseProductsOptions = {}) {
    const { activeOnly = true, categoryFilter = null } = options
    const [products, setProducts] = useState<Product[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadProducts = useCallback(async () => {
        setIsLoading(true)
        setError(null)

        try {
            const data = activeOnly
                ? await productService.getAllActive()
                : await productService.getAll()

            // Filter by category if specified
            const filteredData = categoryFilter
                ? data.filter((p) => p.category_id === categoryFilter)
                : data

            setProducts(filteredData)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'خطا در دریافت محصولات'
            logger.error('useProducts error:', err)
            setError(message)
        } finally {
            setIsLoading(false)
        }
    }, [activeOnly, categoryFilter])

    useEffect(() => {
        loadProducts()
    }, [loadProducts])

    const searchProducts = useCallback(async (query: string): Promise<Product[]> => {
        if (!query.trim()) return []

        try {
            return await productService.search(query)
        } catch (err) {
            logger.error('useProducts search error:', err)
            return []
        }
    }, [])

    const refresh = useCallback(() => {
        loadProducts()
    }, [loadProducts])

    return {
        products,
        isLoading,
        error,
        refresh,
        searchProducts,
    }
}