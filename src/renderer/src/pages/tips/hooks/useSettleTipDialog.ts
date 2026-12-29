import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { tipService } from '@/services/tip.service'
import type { TipEmployeeBalance } from 'src/shared/types'
import { useTips } from '../context/TipsContext'

export function useSettleTipDialog() {
    const { currentShift, loadOverview } = useTips()
    const [settleEmployee, setSettleEmployee] = useState<TipEmployeeBalance | null>(null)
    const [settleAmount, setSettleAmount] = useState('')
    const [settleNote, setSettleNote] = useState('')
    const [isSettling, setIsSettling] = useState(false)

    const openSettleDialog = (employee: TipEmployeeBalance) => {
        if (!currentShift) {
            toast.error('برای پرداخت انعام ابتدا شیفت را باز کنید')
            return
        }
        setSettleEmployee(employee)
        setSettleAmount(String(employee.remaining_amount))
        setSettleNote('')
    }

    const handleSettle = async (event: FormEvent) => {
        event.preventDefault()
        if (!settleEmployee) return
        const numericAmount = Number(settleAmount)
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error('مبلغ پرداخت باید بیشتر از صفر باشد')
            return
        }
        if (numericAmount > settleEmployee.remaining_amount + 0.001) {
            toast.error('مبلغ پرداخت بیشتر از مانده انعام این کارمند است')
            return
        }

        setIsSettling(true)
        try {
            const success = await tipService.settle({
                employee_name: settleEmployee.employee_name,
                amount: numericAmount,
                note: settleNote.trim() || null,
            })
            if (success) {
                setSettleEmployee(null)
                await loadOverview()
            }
        } finally {
            setIsSettling(false)
        }
    }

    return {
        settleEmployee,
        setSettleEmployee,
        settleAmount,
        setSettleAmount,
        settleNote,
        setSettleNote,
        isSettling,
        openSettleDialog,
        handleSettle,
    }
}

export type SettleTipDialogController = ReturnType<typeof useSettleTipDialog>
