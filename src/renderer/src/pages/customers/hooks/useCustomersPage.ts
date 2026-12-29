import { useCallback, useEffect, useState } from 'react'
import { customerService } from '@/services/customer.service'
import { logger } from '@/utils/logger'
import type { Customer } from 'src/shared/types'

export function useCustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
    const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
    const [customerToSettle, setCustomerToSettle] = useState<Customer | null>(null)

    const loadCustomers = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await customerService.list({ page, pageSize, search: searchQuery })
            if (result) {
                setCustomers(result.items)
                setTotal(result.total)
                if (page > result.totalPages) setPage(result.totalPages)
            } else {
                setCustomers([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load customers', error)
            setCustomers([])
            setTotal(0)
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchQuery])

    useEffect(() => { void loadCustomers() }, [loadCustomers])

    const search = (value: string) => { setSearchQuery(value); setPage(1) }
    const changePageSize = (value: string) => { setPageSize(Number(value)); setPage(1) }
    const add = () => { setEditingCustomer(null); setShowForm(true) }
    const edit = (customer: Customer) => { setEditingCustomer(customer); setShowForm(true) }
    const remove = (customer: Customer) => setCustomerToDelete(customer)
    const confirmDelete = async () => {
        if (!customerToDelete) return
        await customerService.delete(customerToDelete.id!)
        await loadCustomers()
        setCustomerToDelete(null)
    }
    const closeForm = () => { setShowForm(false); setEditingCustomer(null); void loadCustomers() }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    return {
        customers, total, page, setPage, pageSize, totalPages, searchQuery, isLoading,
        showForm, editingCustomer, customerToDelete, setCustomerToDelete, customerToSettle,
        setCustomerToSettle, search, changePageSize, add, edit, remove, confirmDelete,
        closeForm, reload: loadCustomers
    }
}
