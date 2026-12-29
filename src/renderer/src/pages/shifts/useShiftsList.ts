import { useCallback, useEffect, useState } from 'react'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import type { Shift, ShiftSortField, ShiftSortOrder } from 'src/shared/types'

export function useShiftsList() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sortBy, setSortBy] = useState<ShiftSortField>('start_time')
    const [sortOrder, setSortOrder] = useState<ShiftSortOrder>('desc')
    const [isLoadingShifts, setIsLoadingShifts] = useState(false)

    const loadShifts = useCallback(async () => {
        setIsLoadingShifts(true)
        try {
            const result = await shiftService.list({ page, pageSize, sortBy, sortOrder })
            if (result) {
                setShifts(result.items)
                setTotal(result.total)
                if (page > result.totalPages) {
                    setPage(result.totalPages)
                }
            } else {
                setShifts([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load shifts', error)
            setShifts([])
            setTotal(0)
        } finally {
            setIsLoadingShifts(false)
        }
    }, [page, pageSize, sortBy, sortOrder])

    useEffect(() => {
        loadShifts()
    }, [loadShifts])

    const handleSort = (field: ShiftSortField) => {
        if (sortBy === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortBy(field)
            setSortOrder(field === 'type' || field === 'status' ? 'asc' : 'desc')
        }
        setPage(1)
    }

    const handlePageSizeChange = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)

    return {
        shifts,
        total,
        page,
        pageSize,
        sortBy,
        sortOrder,
        isLoadingShifts,
        totalPages,
        fromItem,
        toItem,
        loadShifts,
        handleSort,
        handlePageSizeChange,
        setPage,
    }
}
