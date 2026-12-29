import { useCallback, useEffect, useState } from 'react'
import { checkService } from '@/services/check.service'
import { logger } from '@/utils/logger'
import type { Check, CheckListParams, CheckStatus, CheckSummary } from 'src/shared/types'

async function fetchChecks(params: CheckListParams) {
    try {
        return await checkService.list(params)
    } catch (error) {
        logger.error('Failed to load checks', error)
        return null
    }
}

export function useChecksData() {
    const [checks, setChecks] = useState<Check[]>([])
    const [total, setTotal] = useState(0)
    const [summary, setSummary] = useState<CheckSummary | null>(null)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState<CheckStatus | 'all'>('all')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    const loadChecks = useCallback(async () => {
        setIsLoading(true)
        const result = await fetchChecks({
            page,
            pageSize,
            search: searchQuery,
            status: statusFilter,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            sortBy: 'created_at',
            sortOrder: 'desc',
        })
        if (result) {
            setChecks(result.items)
            setTotal(result.total)
            if (page > result.totalPages) {
                setPage(result.totalPages)
            }
        } else {
            setChecks([])
            setTotal(0)
        }
        setIsLoading(false)
    }, [page, pageSize, searchQuery, statusFilter, startDate, endDate])

    const loadSummary = useCallback(async () => {
        const data = await checkService.getSummary()
        setSummary(data)
    }, [])

    useEffect(() => {
        loadChecks()
    }, [loadChecks])

    useEffect(() => {
        loadSummary()
    }, [loadSummary])

    const reload = useCallback(() => {
        loadChecks()
        loadSummary()
    }, [loadChecks, loadSummary])

    const clearFilters = () => {
        setSearchQuery('')
        setStatusFilter('all')
        setStartDate('')
        setEndDate('')
        setPage(1)
    }

    const changeSearch = (value: string) => {
        setSearchQuery(value)
        setPage(1)
    }

    const changeStatus = (value: CheckStatus | 'all') => {
        setStatusFilter(value)
        setPage(1)
    }

    const changeStartDate = (value: string) => {
        setStartDate(value)
        setPage(1)
    }

    const changeEndDate = (value: string) => {
        setEndDate(value)
        setPage(1)
    }

    const changePageSize = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)
    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        statusFilter !== 'all' ||
        startDate !== '' ||
        endDate !== ''

    return {
        checks,
        total,
        summary,
        page,
        pageSize,
        searchQuery,
        statusFilter,
        startDate,
        endDate,
        isLoading,
        setPage,
        totalPages,
        fromItem,
        toItem,
        hasActiveFilters,
        reload,
        clearFilters,
        changeSearch,
        changeStatus,
        changeStartDate,
        changeEndDate,
        changePageSize,
    }
}
