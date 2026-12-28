import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/libs/utils'
import { useCartStore } from '@/stores/cartStore'
import { useQuickPaymentStore } from '@/stores/quickPaymentStore'
import { bankCardService } from '@/services/bankCard.service'
import { invoiceService } from '@/services/invoice.service'
import { shiftService } from '@/services/shift.service'
import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type { BankCard, CreatePaymentInput, Customer } from 'src/shared/types'
import { Banknote, Check, CreditCard, HandCoins, Loader2, Plus, X, Zap } from 'lucide-react'

interface QuickCheckoutProps {
    customer: Customer | null
    onComplete: () => void
}

export function QuickCheckout({ customer, onComplete }: QuickCheckoutProps) {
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
                active: 1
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
        const normalizedTipAmount = Number.isFinite(tipAmount) ? Math.max(0, tipAmount) : 0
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
                customer_id: customer?.id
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
                    total: item.cartTotal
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
                    payment_purpose: 'new_invoice'
                }
            ]

            const completed = await invoiceService.complete(
                {
                    invoice_id: invoice.id,
                    totals: {
                        subtotal: subtotalAmount,
                        discount: totalDiscount,
                        total: totalAmount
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
                                      pay_immediately: tipPaidImmediately
                                  }
                              ]
                            : undefined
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
                    `انعام ${new Intl.NumberFormat('fa-IR').format(normalizedTipAmount)} تومانی در آورده‌های شیفت ثبت و نگهداری می‌شود`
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

    return (
        <div className="mt-3 shrink-0 space-y-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary">
                        <Zap className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold">ثبت سریع</span>
                </div>

                <div className="flex rounded-lg border border-border bg-secondary/50 p-0.5">
                    <button
                        type="button"
                        onClick={() => setMethod('cash')}
                        className={cn(
                            'flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium transition-colors',
                            !isCard
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <Banknote className="h-3.5 w-3.5" />
                        نقدی
                    </button>
                    <button
                        type="button"
                        onClick={() => setMethod('card')}
                        className={cn(
                            'flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium transition-colors',
                            isCard
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <CreditCard className="h-3.5 w-3.5" />
                        کارت بانکی
                    </button>
                </div>

                {isCard && (
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                        {bankCards.map((card) => (
                            <Button
                                key={card.id}
                                type="button"
                                variant={card.id === bankCardId ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setBankCardId(card.id ?? null)}
                                className="h-8 rounded-lg px-2.5 text-[11px]"
                            >
                                {card.bank_name}
                                <span className="font-mono text-[10px] opacity-80">
                                    {card.card_number.slice(-4)}
                                </span>
                            </Button>
                        ))}
                        {cardsLoaded && bankCards.length === 0 && (
                            <span className="text-[11px] text-muted-foreground">
                                کارت بانکی ثبت نشده است
                            </span>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAddCard((value) => !value)}
                            className="h-8 rounded-lg px-2.5 text-[11px]"
                        >
                            {showAddCard ? (
                                <X className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
                            {showAddCard ? 'بستن' : 'کارت جدید'}
                        </Button>
                    </div>
                )}

                <Button
                    type="button"
                    variant={showTip || tipAmount > 0 ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setShowTip((value) => !value)}
                    className="h-10 shrink-0 rounded-xl px-3 text-[11px]"
                >
                    <HandCoins className="h-3.5 w-3.5" />
                    انعام
                    {tipAmount > 0 && (
                        <span className="font-mono text-[10px] opacity-90">
                            {new Intl.NumberFormat('fa-IR').format(tipAmount)}
                        </span>
                    )}
                </Button>

                <Button
                    onClick={handleQuickCheckout}
                    disabled={items.length === 0 || isProcessing}
                    className="ms-auto h-10 shrink-0 rounded-xl px-4 text-xs font-bold shadow-sm max-lg:w-full"
                >
                    {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Check className="h-4 w-4" />
                    )}
                    {isCard ? 'ثبت خرید کارتی' : 'ثبت خرید نقدی'}
                </Button>
            </div>

            {showTip && (
                <div className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-2.5">
                    <div className="min-w-[130px] flex-1 space-y-1">
                        <Label htmlFor="quick-tip-employee" className="text-[10px] text-muted-foreground">
                            نام کارمند
                        </Label>
                        <Input
                            id="quick-tip-employee"
                            value={tipEmployee}
                            onChange={(event) => setTipEmployee(event.target.value)}
                            placeholder="مثلاً علی"
                            className="h-8 rounded-lg text-xs"
                        />
                    </div>
                    <div className="min-w-[120px] flex-1 space-y-1">
                        <Label htmlFor="quick-tip-amount" className="text-[10px] text-muted-foreground">
                            مبلغ انعام (تومان) - جدا از فاکتور
                        </Label>
                        <Input
                            id="quick-tip-amount"
                            type="number"
                            min={0}
                            value={tipAmount || ''}
                            onChange={(event) => setTipAmount(Number(event.target.value))}
                            placeholder="۰"
                            className="h-8 rounded-lg text-xs"
                        />
                    </div>
                    <div className="flex min-w-[180px] flex-1 items-center gap-2 pb-1">
                        <Checkbox
                            id="quick-tip-paid"
                            checked={tipPaidImmediately}
                            onCheckedChange={(checked) =>
                                setTipPaidImmediately(checked === true)
                            }
                        />
                        <Label
                            htmlFor="quick-tip-paid"
                            className="cursor-pointer text-[11px] leading-tight"
                        >
                            پرداخت انعام در همین شیفت
                            <span className="block text-[10px] font-normal text-muted-foreground">
                                در غیر این صورت در آورده‌ها ثبت و بعداً پرداخت می‌شود
                            </span>
                        </Label>
                    </div>
                </div>
            )}

            {isCard && showAddCard && (
                <form
                    onSubmit={handleAddCard}
                    className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-border bg-secondary/30 p-2.5"
                >
                    <div className="min-w-[130px] flex-1 space-y-1">
                        <Label
                            htmlFor="quick-bank-name"
                            className="text-[10px] text-muted-foreground"
                        >
                            نام بانک
                        </Label>
                        <Input
                            id="quick-bank-name"
                            value={bankName}
                            onChange={(event) => setBankName(event.target.value)}
                            placeholder="مثلاً ملت"
                            className="h-8 rounded-lg text-xs"
                            autoFocus
                        />
                    </div>
                    <div className="min-w-[150px] flex-1 space-y-1">
                        <Label
                            htmlFor="quick-card-number"
                            className="text-[10px] text-muted-foreground"
                        >
                            شماره کارت
                        </Label>
                        <Input
                            id="quick-card-number"
                            value={cardNumber}
                            onChange={(event) =>
                                setCardNumber(event.target.value.replace(/\D/g, '').slice(0, 16))
                            }
                            dir="ltr"
                            inputMode="numeric"
                            placeholder="1234567890123456"
                            className="h-8 rounded-lg text-left font-mono text-xs"
                        />
                    </div>
                    <div className="min-w-[130px] flex-1 space-y-1">
                        <Label
                            htmlFor="quick-holder-name"
                            className="text-[10px] text-muted-foreground"
                        >
                            نام دارنده
                        </Label>
                        <Input
                            id="quick-holder-name"
                            value={holderName}
                            onChange={(event) => setHolderName(event.target.value)}
                            className="h-8 rounded-lg text-xs"
                        />
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        disabled={isSavingCard}
                        className="h-8 rounded-lg px-3 text-[11px]"
                    >
                        {isSavingCard ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <Plus className="h-3.5 w-3.5" />
                        )}
                        ذخیره کارت
                    </Button>
                </form>
            )}
        </div>
    )
}