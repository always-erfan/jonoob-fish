import { useEffect, useState } from 'react'
import { logger } from '@/utils/logger'
import type { BankCard, Customer } from 'src/shared/types'
import { createPaymentRow, type PaymentRow } from '../paymentUtils'

interface UsePaymentFormOptions {
    initialCustomer: Customer | null
    totalAmount: number
    onCustomerChange?: (customer: Customer | null) => void
}

export function usePaymentForm({
    initialCustomer,
    totalAmount,
    onCustomerChange,
}: UsePaymentFormOptions) {
    const [customer, setCustomer] = useState<Customer | null>(initialCustomer)
    const [showCustomerSelect, setShowCustomerSelect] = useState(false)
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [payments, setPayments] = useState<PaymentRow[]>([createPaymentRow('1')])
    const [tipAmount, setTipAmount] = useState(0)
    const [tipEmployee, setTipEmployee] = useState('')
    const [tipMethod, setTipMethod] = useState<'cash' | 'card'>('cash')
    const [tipBankCardId, setTipBankCardId] = useState<number | null>(null)
    const [tipPaidImmediately, setTipPaidImmediately] = useState(false)

    useEffect(() => {
        const loadBankCards = async () => {
            try {
                const result = await window.api.bankCards.getAllActive()
                if (result.success && result.data) {
                    setBankCards(result.data)
                }
            } catch (error) {
                logger.error('Failed to load bank cards', error)
            }
        }

        loadBankCards()
        setPayments([createPaymentRow('1', totalAmount)])
    }, [totalAmount])

    const handleAddPayment = () => {
        setPayments((prev) => {
            const totalPaid = prev.reduce((sum, p) => sum + p.amount, 0)
            const remainingAmount = totalAmount - totalPaid
            return [
                ...prev,
                createPaymentRow(Date.now().toString(), Math.max(0, remainingAmount)),
            ]
        })
    }

    const handleRemovePayment = (id: string) => {
        setPayments((prev) => prev.filter((p) => p.id !== id))
    }

    const handleUpdatePayment = <K extends keyof PaymentRow>(
        id: string,
        field: K,
        value: PaymentRow[K]
    ) => {
        setPayments((prev) =>
            prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
        )
    }

    const handleCustomerSelected = (selectedCustomer: Customer | null) => {
        setCustomer(selectedCustomer)
        onCustomerChange?.(selectedCustomer)
    }

    return {
        customer,
        showCustomerSelect,
        setShowCustomerSelect,
        bankCards,
        payments,
        tipAmount,
        setTipAmount,
        tipEmployee,
        setTipEmployee,
        tipMethod,
        setTipMethod,
        tipBankCardId,
        setTipBankCardId,
        tipPaidImmediately,
        setTipPaidImmediately,
        handleAddPayment,
        handleRemovePayment,
        handleUpdatePayment,
        handleCustomerSelected,
    }
}

export type PaymentFormState = ReturnType<typeof usePaymentForm>
