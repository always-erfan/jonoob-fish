import { useCallback, useEffect, useState } from 'react'
import { invoiceService } from '@/services/invoice.service'
import { logger } from '@/utils/logger'
import type { InvoiceListItem, InvoiceStatus, SaleType } from 'src/shared/types'

export function useInvoicesList() {
    const [invoices, setInvoices] = useState<InvoiceListItem[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all')
    const [saleTypeFilter, setSaleTypeFilter] = useState<SaleType | 'all'>('all')
    const [isLoading, setIsLoading] = useState(false)
    const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceListItem | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const loadInvoices = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await invoiceService.list({
                page,
                pageSize,
                search: searchQuery,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                status: statusFilter,
                saleType: saleTypeFilter,
                sortBy: 'created_at',
                sortOrder: 'desc'
            })
            if (result) {
                setInvoices(result.items)
                setTotal(result.total)
                if (page > result.totalPages) setPage(result.totalPages)
            } else {
                setInvoices([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load invoices', error)
            setInvoices([])
            setTotal(0)
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchQuery, startDate, endDate, statusFilter, saleTypeFilter])

    useEffect(() => {
        void loadInvoices()
    }, [loadInvoices])

    const updateFilter = (setter: (value: string) => void, value: string) => {
        setter(value)
        setPage(1)
    }

    const clearFilters = () => {
        setSearchQuery('')
        setStartDate('')
        setEndDate('')
        setStatusFilter('all')
        setSaleTypeFilter('all')
        setPage(1)
    }

    const handlePageSizeChange = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const handleDeleteInvoice = async () => {
        if (!invoiceToDelete?.id) return
        setIsDeleting(true)
        try {
            const deleted = await invoiceService.delete(invoiceToDelete.id)
            if (deleted) {
                setInvoiceToDelete(null)
                await loadInvoices()
            }
        } finally {
            setIsDeleting(false)
        }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        startDate !== '' ||
        endDate !== '' ||
        statusFilter !== 'all' ||
        saleTypeFilter !== 'all'

    return {
        invoices, total, page, setPage, pageSize, totalPages,
        searchQuery, setSearchQuery, startDate, setStartDate,
        endDate, setEndDate, statusFilter, setStatusFilter,
        saleTypeFilter, setSaleTypeFilter, isLoading,
        invoiceToDelete, setInvoiceToDelete, isDeleting,
        updateFilter, clearFilters, handlePageSizeChange,
        handleDeleteInvoice, hasActiveFilters
    }
}

export type InvoicesListState = ReturnType<typeof useInvoicesList>
