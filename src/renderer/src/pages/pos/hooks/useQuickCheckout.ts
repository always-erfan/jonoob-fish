import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useCartStore } from '@/stores/cartStore'
import { useQuickPaymentStore } from '@/stores/quickPaymentStore'
import { bankCardService } from '@/services/bankCard.service'
import { invoiceService } from '@/services/invoice.service'
import { shiftService } from '@/services/shift.service'
import { formatNumber } from '@/libs/format'
import { logger } from '@/utils/logger'
import type { BankCard, CreatePaymentInput, Customer } from 'src/shared/types'

const normalizeTipAmount = (value: number) =>
    Number.isFinite(value) ? Math.max(0, value) : 0

export function useQuickCheckout(customer: Customer | null, onComplete: () => void) {
    const items = useCartStore((state) => state.items)
    const totalAmount = useCartStore((state) => state.totalAmount)
    const subtotalAmount = useCartStore((state) => state.subtotalAmount)
    const totalDiscount = useCartStore((state) => state.totalDiscount)
    const method = useQuickPaymentStore((state) => state.method)
    const bankCardId = useQuickPaymentStore((state) => state.bankCardId)
    const setMethod = useQuickPaymentStore((state) => state.setMethod)
    const setBankCardId = useQuickPaymentStore((state) => state.setBankCardId)

    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [cardsLoaded, setCardsLoaded] = useState(false)
    const [showAddCard, setShowAddCard] = useState(false)
    const [bankName, setBankName] = useState('')
    const [cardNumber, setCardNumber] = useState('')
    const [holderName, setHolderName] = useState('')
    const [isSavingCard, setIsSavingCard] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [showTip, setShowTip] = useState(false)
    const [tipAmount, setTipAmount] = useState(0)
    const [tipEmployee, setTipEmployee] = useState('')
    const [tipPaidImmediately, setTipPaidImmediately] = useState(false)

    useEffect(() => {
        let cancelled = false

        bankCardService.getAllActive().then((data) => {
            if (cancelled) return
            setBankCards(data)
            setCardsLoaded(true)

            const store = useQuickPaymentStore.getState()
            if (store.bankCardId !== null) {
                if (!data.some((card) => card.id === store.bankCardId)) {
                    store.setBankCardId(null)
                }
            } else if (data.length === 1) {
                store.setBankCardId(data[0].id ?? null)
            }
        })

        return () => {
            cancelled = true
        }
    }, [])

    const isCard = method === 'card'
    const selectedCard = bankCards.find((card) => card.id === bankCardId) ?? null

    const handleAddCard = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const trimmedBankName = bankName.trim()
        if (!trimmedBankName) {
            toast.error('نام بانک را وارد کنید')
            return
        }
        if (cardNumber.length !== 16) {
            toast.error('شماره کارت باید ۱۶ رقم باشد')
            return
        }

        setIsSavingCard(true)
        try {
            const created = await bankCardService.create({
                bank_name: trimmedBankName,
                card_number: cardNumber,
                holder_name: holderName.trim() || null,
                active: 1,
            })
            if (!created) return

            const data = await bankCardService.getAllActive()
            setBankCards(data)
            setCardsLoaded(true)

            const newCard = data.find((card) => card.card_number === cardNumber)
            if (newCard?.id) {
                setBankCardId(newCard.id)
            }

            setBankName('')
            setCardNumber('')
            setHolderName('')
            setShowAddCard(false)
        } finally {
            setIsSavingCard(false)
        }
    }

    const handleQuickCheckout = async () => {
        if (items.length === 0) {
            toast.error('سبد خرید خالی است')
            return
        }
        if (method === 'card' && !selectedCard) {
            toast.error('برای پرداخت کارتی، کارت بانکی را انتخاب کنید')
            return
        }
        const normalizedTipAmount = normalizeTipAmount(tipAmount)
        if (normalizedTipAmount > 0 && !tipEmployee.trim()) {
            toast.error('نام کارمند برای انعام را وارد کنید')
            return
        }

        setIsProcessing(true)
        try {
            const shift = await shiftService.getOpenShift()
            if (!shift) {
                toast.error('هیچ شیفت بازی وجود ندارد')
                return
            }

            const invoice = await invoiceService.create({
                shift_id: shift.id!,
                user_id: 1,
                customer_id: customer?.id,
            })
            if (!invoice) return

            for (const item of items) {
                const added = await invoiceService.addItem({
                    invoice_id: invoice.id,
                    product_id: item.id!,
                    product_name: item.name,
                    quantity: item.cartQuantity,
                    unit_price: item.sale_price,
                    discount: item.discount,
                    total: item.cartTotal,
                })
                if (!added) return
            }

            const payments: CreatePaymentInput[] = [
                {
                    invoice_id: invoice.id,
                    amount: totalAmount,
                    method,
                    bank_card_id: isCard ? selectedCard?.id ?? null : null,
                    card_number_masked:
                        isCard && selectedCard
                            ? `****${selectedCard.card_number.slice(-4)}`
                            : null,
                    trace_number: null,
                    is_credit: 0,
                    customer_id: customer?.id ?? null,
                    payment_purpose: 'new_invoice',
                },
            ]

            const completed = await invoiceService.complete(
                {
                    invoice_id: invoice.id,
                    totals: {
                        subtotal: subtotalAmount,
                        discount: totalDiscount,
                        total: totalAmount,
                    },
                    payments,
                    tips:
                        normalizedTipAmount > 0
                            ? [
                                  {
                                      employee_name: tipEmployee.trim(),
                                      amount: normalizedTipAmount,
                                      method,
                                      bank_card_id: isCard ? selectedCard?.id ?? null : null,
                                      pay_immediately: tipPaidImmediately,
                                  },
                              ]
                            : undefined,
                },
                { silent: true }
            )
            if (!completed) return

            logger.success(`Invoice ${invoice.invoice_number} completed via quick ${method} checkout`)
            toast.success(
                `فاکتور ${invoice.invoice_number} با پرداخت ${isCard ? 'کارتی' : 'نقدی'} ثبت شد`
            )
            if (normalizedTipAmount > 0 && !tipPaidImmediately) {
                toast.info(
                    `انعام ${formatNumber(normalizedTipAmount)} تومانی در آورده‌های شیفت ثبت و نگهداری می‌شود`
                )
            }
            setTipAmount(0)
            setTipEmployee('')
            setTipPaidImmediately(false)
            setShowTip(false)
            onComplete()
        } catch (error) {
            logger.error('Failed to complete quick checkout', error)
            toast.error('خطا در ثبت سریع خرید')
        } finally {
            setIsProcessing(false)
        }
    }

    return {
        items,
        method,
        setMethod,
        bankCardId,
        setBankCardId,
        bankCards,
        cardsLoaded,
        showAddCard,
        setShowAddCard,
        bankName,
        setBankName,
        cardNumber,
        setCardNumber,
        holderName,
        setHolderName,
        isSavingCard,
        isProcessing,
        showTip,
        setShowTip,
        tipAmount,
        setTipAmount,
        tipEmployee,
        setTipEmployee,
        tipPaidImmediately,
        setTipPaidImmediately,
        isCard,
        handleAddCard,
        handleQuickCheckout,
    }
}

export type QuickCheckoutState = ReturnType<typeof useQuickCheckout>
