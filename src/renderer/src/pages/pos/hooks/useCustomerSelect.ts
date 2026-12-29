import { useEffect, useState, type FormEvent } from 'react'
import { customerService } from '@/services/customer.service'
import type { Customer } from 'src/shared/types'

export function useCustomerSelect(isOpen: boolean, onClose: () => void, onSelect: (customer: Customer | null) => void) {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
    const [mode, setMode] = useState<'list' | 'create'>('list')
    const [newName, setNewName] = useState('')
    const [newPhone, setNewPhone] = useState('')
    const [nameError, setNameError] = useState('')
    const [isCreating, setIsCreating] = useState(false)

    const loadCustomers = async () => {
        const data = await customerService.getAll()
        setCustomers(data.filter((c) => c.active === 1))
    }

    useEffect(() => {
        if (!isOpen) return
        void loadCustomers()
        setMode('list')
        setSearchQuery('')
        setSelectedCustomer(null)
        setNewName('')
        setNewPhone('')
        setNameError('')
        setIsCreating(false)
    }, [isOpen])

    const filteredCustomers = customers.filter(
        (customer) =>
            customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            customer.phone?.includes(searchQuery)
    )

    const handleSelect = () => {
        onSelect(selectedCustomer)
        onClose()
    }

    const handleClearSelection = () => {
        setSelectedCustomer(null)
        onSelect(null)
        onClose()
    }

    const openCreateMode = () => {
        setNameError('')
        setNewName(searchQuery.trim())
        setNewPhone('')
        setMode('create')
    }

    const handleCreate = async (e: FormEvent) => {
        e.preventDefault()
        const name = newName.trim()
        const phone = newPhone.trim()
        if (!name) {
            setNameError('نام مشتری الزامی است')
            return
        }
        setIsCreating(true)
        try {
            const success = await customerService.create({
                name,
                phone: phone || null,
                address: null,
                notes: null,
                credit: 0,
                active: 1
            })
            if (!success) return
            const data = await customerService.getAll()
            const activeCustomers = data.filter((c) => c.active === 1)
            setCustomers(activeCustomers)
            const created = activeCustomers
                .filter((c) => c.name === name && (c.phone || '') === phone)
                .sort((a, b) => (b.id || 0) - (a.id || 0))[0]
            if (created) {
                onSelect(created)
                onClose()
            } else {
                setMode('list')
            }
        } finally {
            setIsCreating(false)
        }
    }

    return {
        filteredCustomers, searchQuery, setSearchQuery, selectedCustomer, setSelectedCustomer,
        mode, setMode, newName, setNewName, newPhone, setNewPhone, nameError, setNameError,
        isCreating, handleSelect, handleClearSelection, openCreateMode, handleCreate
    }
}
