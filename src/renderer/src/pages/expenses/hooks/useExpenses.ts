import { useEffect, useState } from 'react'
import { useShiftStore } from '@/stores/shiftStore'
import { expenseService } from '@/services/expense.service'
import type { Expense } from 'src/shared/types'

export function useExpenses() {
    const { currentShift } = useShiftStore()
    const [expenses, setExpenses] = useState<Expense[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null)

    const loadExpenses = async () => {
        if (!currentShift) return
        setIsLoading(true)
        setExpenses(await expenseService.getByShift(currentShift.id!))
        setIsLoading(false)
    }

    useEffect(() => { if (currentShift) void loadExpenses() }, [currentShift])

    const confirmDelete = async () => {
        if (!expenseToDelete) return
        await expenseService.delete(expenseToDelete.id!)
        await loadExpenses()
        setExpenseToDelete(null)
    }

    const closeForm = () => { setShowForm(false); void loadExpenses() }

    return {
        currentShift, expenses, isLoading, showForm, setShowForm, expenseToDelete,
        setExpenseToDelete, confirmDelete, closeForm
    }
}
