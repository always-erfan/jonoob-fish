import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { bankCardService } from '@/services/bankCard.service'
import { tipService } from '@/services/tip.service'
import type { BankCard } from 'src/shared/types'
import { useTips } from '../context/TipsContext'

export function useTipCreateDialog() {
    const { currentShift, loadOverview } = useTips()
    const [showCreate, setShowCreate] = useState(false)
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [employeeName, setEmployeeName] = useState('')
    const [amount, setAmount] = useState('')
    const [method, setMethod] = useState<'cash' | 'card'>('cash')
    const [bankCardId, setBankCardId] = useState<string>('')
    const [note, setNote] = useState('')
    const [payImmediately, setPayImmediately] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const openCreateDialog = async () => {
        if (!currentShift) {
            toast.error('برای ثبت انعام ابتدا شیفت را باز کنید')
            return
        }
        const cards = await bankCardService.getAllActive()
        setBankCards(cards)
        setEmployeeName('')
        setAmount('')
        setMethod('cash')
        setBankCardId('')
        setNote('')
        setPayImmediately(false)
        setShowCreate(true)
    }

    const handleCreate = async (event: FormEvent) => {
        event.preventDefault()
        if (!currentShift) return
        const numericAmount = Number(amount)
        if (!employeeName.trim()) {
            toast.error('نام کارمند را وارد کنید')
            return
        }
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error('مبلغ انعام باید بیشتر از صفر باشد')
            return
        }
        if (method === 'card' && !bankCardId) {
            toast.error('کارت بانکی را انتخاب کنید')
            return
        }

        setIsSaving(true)
        try {
            const success = await tipService.create({
                shift_id: currentShift.id!,
                employee_name: employeeName.trim(),
                amount: numericAmount,
                method,
                bank_card_id: method === 'card' ? Number(bankCardId) : null,
                note: note.trim() || null,
                pay_immediately: payImmediately,
            })
            if (success) {
                setShowCreate(false)
                await loadOverview()
            }
        } finally {
            setIsSaving(false)
        }
    }

    return {
        showCreate,
        setShowCreate,
        bankCards,
        employeeName,
        setEmployeeName,
        amount,
        setAmount,
        method,
        setMethod,
        bankCardId,
        setBankCardId,
        note,
        setNote,
        payImmediately,
        setPayImmediately,
        isSaving,
        openCreateDialog,
        handleCreate,
    }
}

export type TipCreateDialogController = ReturnType<typeof useTipCreateDialog>
