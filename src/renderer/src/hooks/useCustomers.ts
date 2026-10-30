import { useState, useEffect, useCallback } from 'react'
import { customerService } from '@/services/customer.service'
import type { Customer } from 'src/shared/types'
import { logger } from '@/utils/logger'

export function useCustomers() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadCustomers = useCallback(async () => {
        setIsLoading(true)
        setError(null)

        try {
            const data = await customerService.getAll()
            setCustomers(data)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'خطا در دریافت مشتریان'
            logger.error('useCustomers error:', err)
            setError(message)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadCustomers()
    }, [loadCustomers])

    const searchCustomers = useCallback(async (query: string): Promise<Customer[]> => {
        if (!query.trim()) return []

        try {
            return await customerService.search(query)
        } catch (err) {
            logger.error('useCustomers search error:', err)
            return []
        }
    }, [])

    const refresh = useCallback(() => {
        loadCustomers()
    }, [loadCustomers])

    return {
        customers,
        isLoading,
        error,
        refresh,
        searchCustomers,
    }
}