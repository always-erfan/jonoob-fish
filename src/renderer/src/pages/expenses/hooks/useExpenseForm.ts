import { useForm } from 'react-hook-form'
import { useShiftStore } from '@/stores/shiftStore'
import { expenseService } from '@/services/expense.service'

export interface ExpenseFormData {
    category: string
    description: string
    amount: number
}

export function useExpenseForm(onClose: () => void) {
    const { currentShift } = useShiftStore()
    const form = useForm<ExpenseFormData>()
    const onSubmit = async (data: ExpenseFormData) => {
        if (!currentShift) return
        await expenseService.create({
            shift_id: currentShift.id!,
            amount: data.amount,
            category: data.category || null,
            description: data.description,
            user_id: 1
        })
        onClose()
    }
    return { form, onSubmit }
}
