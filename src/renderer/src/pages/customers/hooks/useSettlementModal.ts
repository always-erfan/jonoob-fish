import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createEmptyCheckDetails, validateCheckDetails, type CheckDetailsValue } from '@/components/common/CheckFields'
import { creditService } from '@/services/credit.service'
import { useShiftStore } from '@/stores/shiftStore'
import type { BankCard, CreditInvoiceInfo, SettlementPaymentMethod } from 'src/shared/types'

interface Params {
    isOpen: boolean
    customerId: number
    onSuccess: () => void
    onClose: () => void
}

export function useSettlementModal({ isOpen, customerId, onSuccess, onClose }: Params) {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [invoices, setInvoices] = useState<CreditInvoiceInfo[]>([])
    const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<number[]>([])
    const [amount, setAmount] = useState(0)
    const [paymentMethod, setPaymentMethod] = useState<SettlementPaymentMethod>('cash')
    const [bankCardId, setBankCardId] = useState<number | null>(null)
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [checkDetails, setCheckDetails] = useState<CheckDetailsValue>(createEmptyCheckDetails)
    const [isProcessing, setIsProcessing] = useState(false)

    const loadCreditInvoices = async () => {
        const data = await creditService.getCreditInvoices(customerId)
        setInvoices(data)
        setSelectedInvoiceIds([])
        setAmount(0)
        setPaymentMethod('cash')
        setBankCardId(null)
        setCheckDetails(createEmptyCheckDetails())
    }

    const loadBankCards = async () => {
        try {
            const result = await window.api.bankCards.getAllActive()
            if (result.success && result.data) setBankCards(result.data)
        } catch (error) {
            console.error('Failed to load bank cards', error)
        }
    }

    useEffect(() => {
        if (!isOpen || !customerId) return
        void loadCurrentShift()
        void loadCreditInvoices()
        void loadBankCards()
    }, [isOpen, customerId])

    const totalOutstanding = invoices.reduce((sum, inv) => sum + inv.remaining, 0)
    const selectedTotal = invoices.filter((inv) => selectedInvoiceIds.includes(inv.invoice_id)).reduce((sum, inv) => sum + inv.remaining, 0)
    const maxPayable = selectedInvoiceIds.length > 0 ? selectedTotal : totalOutstanding

    const handleSelectAll = () => {
        if (selectedInvoiceIds.length === invoices.length) {
            setSelectedInvoiceIds([])
            setAmount(0)
        } else {
            setSelectedInvoiceIds(invoices.map((inv) => inv.invoice_id))
            setAmount(totalOutstanding)
        }
    }

    const handleSelectInvoice = (invoiceId: number) => {
        const invoice = invoices.find((inv) => inv.invoice_id === invoiceId)
        if (!invoice) return
        if (selectedInvoiceIds.includes(invoiceId)) {
            setSelectedInvoiceIds(selectedInvoiceIds.filter((id) => id !== invoiceId))
            setAmount(Math.max(0, amount - invoice.remaining))
        } else {
            setSelectedInvoiceIds([...selectedInvoiceIds, invoiceId])
            setAmount(Math.min(totalOutstanding, amount + invoice.remaining))
        }
    }

    const handleSubmit = async () => {
        if (!currentShift) { toast.error('هیچ شیفت بازی وجود ندارد'); return }
        if (invoices.length === 0) { toast.error('فاکتور بدهکاری برای تسویه وجود ندارد'); return }
        if (amount <= 0) { toast.error('مبلغ پرداختی باید بیشتر از صفر باشد'); return }
        if (amount > maxPayable + 0.001) {
            toast.error(selectedInvoiceIds.length > 0
                ? 'مبلغ پرداختی نمی‌تواند بیشتر از بدهی فاکتورهای انتخاب‌شده باشد'
                : 'مبلغ پرداختی نمی‌تواند بیشتر از کل بدهی باشد')
            return
        }
        if (paymentMethod === 'check') {
            const checkError = validateCheckDetails(checkDetails)
            if (checkError) { toast.error(checkError); return }
        }
        setIsProcessing(true)
        const success = await creditService.receivePayment({
            customer_id: customerId,
            amount,
            shift_id: currentShift.id!,
            user_id: currentShift.user_id,
            method: paymentMethod,
            bank_card_id: paymentMethod === 'card' ? bankCardId ?? undefined : undefined,
            check: paymentMethod === 'check' ? {
                check_number: checkDetails.check_number.trim(),
                bank_name: checkDetails.bank_name.trim() || null,
                registered_date: checkDetails.registered_date,
                due_date: checkDetails.due_date,
                notes: checkDetails.notes.trim() || null
            } : undefined,
            target_invoice_ids: selectedInvoiceIds.length > 0 ? selectedInvoiceIds : undefined
        })
        setIsProcessing(false)
        if (success) { onSuccess(); onClose() }
    }

    return {
        invoices, selectedInvoiceIds, amount, setAmount, paymentMethod, setPaymentMethod,
        bankCardId, setBankCardId, bankCards, checkDetails, setCheckDetails, isProcessing,
        totalOutstanding, selectedTotal, maxPayable, handleSelectAll, handleSelectInvoice, handleSubmit
    }
}

export type SettlementState = ReturnType<typeof useSettlementModal>
