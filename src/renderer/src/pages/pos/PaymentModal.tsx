import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useCartStore } from '@/stores/cartStore'
import { invoiceService } from '@/services/invoice.service'
import { shiftService } from '@/services/shift.service'
import { CustomerSelect } from './CustomerSelect'
import {
    CheckFields,
    createEmptyCheckDetails,
    validateCheckDetails,
    type CheckDetailsValue,
} from '@/components/common/CheckFields'
import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import {
    CreditCard,
    Banknote,
    User,
    Plus,
    Trash2,
    Landmark,
    FileText,
} from 'lucide-react'
import type { Customer, BankCard, PaymentMethod, CreatePaymentInput } from 'src/shared/types'

interface PaymentRow {
    id: string
    method: PaymentMethod
    amount: number
    bank_card_id: number | null
    trace_number: string
    check: CheckDetailsValue
}

interface PaymentModalProps {
    isOpen: boolean
    onClose: () => void
    onComplete: () => void
    initialCustomer?: Customer | null
    onCustomerChange?: (customer: Customer | null) => void
}

export function PaymentModal({ isOpen, onClose, onComplete, initialCustomer = null, onCustomerChange }: PaymentModalProps) {
    const { items, totalAmount, subtotalAmount, totalDiscount } = useCartStore()
    const [customer, setCustomer] = useState<Customer | null>(initialCustomer)
    const [showCustomerSelect, setShowCustomerSelect] = useState(false)
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [payments, setPayments] = useState<PaymentRow[]>([
        {
            id: '1',
            method: 'cash',
            amount: 0,
            bank_card_id: null,
            trace_number: '',
            check: createEmptyCheckDetails(),
        },
    ])
    const [isProcessing, setIsProcessing] = useState(false)
    const [tipAmount, setTipAmount] = useState(0)
    const [tipEmployee, setTipEmployee] = useState('')
    const [tipMethod, setTipMethod] = useState<'cash' | 'card'>('cash')
    const [tipBankCardId, setTipBankCardId] = useState<number | null>(null)
    const [tipPaidImmediately, setTipPaidImmediately] = useState(false)

    useEffect(() => {
        loadBankCards()
        setPayments([{
            id: '1',
            method: 'cash',
            amount: totalAmount,
            bank_card_id: null,
            trace_number: '',
            check: createEmptyCheckDetails(),
        }])
    }, [totalAmount])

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

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
    const remainingAmount = totalAmount - totalPaid

    const handleAddPayment = () => {
        const newPayment: PaymentRow = {
            id: Date.now().toString(),
            method: 'cash',
            amount: Math.max(0, remainingAmount),
            bank_card_id: null,
            trace_number: '',
            check: createEmptyCheckDetails(),
        }
        setPayments([...payments, newPayment])
    }

    const handleRemovePayment = (id: string) => {
        setPayments(payments.filter((p) => p.id !== id))
    }

    const handleUpdatePayment = (id: string, field: keyof PaymentRow, value: any) => {
        setPayments(
            payments.map((p) => (p.id === id ? { ...p, [field]: value } : p))
        )
    }

    const handleComplete = async () => {
        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
        const creditAmount = payments
            .filter(p => p.method === 'credit')
            .reduce((sum, p) => sum + p.amount, 0)
        const checkPayments = payments.filter((p) => p.method === 'check')

        if (totalPaid !== totalAmount) {
            toast.error(`مبلغ پرداختی (${formatPrice(totalPaid)}) با مبلغ کل (${formatPrice(totalAmount)}) مطابقت ندارد`)
            return
        }

        if (creditAmount > 0 && !customer) {
            toast.error('برای ثبت نسیه باید یک مشتری انتخاب کنید')
            return
        }

        if (checkPayments.length > 0 && !customer) {
            toast.error('برای ثبت فروش چکی باید یک مشتری انتخاب کنید')
            return
        }

        for (const payment of checkPayments) {
            const checkError = validateCheckDetails(payment.check)
            if (checkError) {
                toast.error(checkError)
                return
            }
        }

        const normalizedTipAmount = Number.isFinite(tipAmount) ? Math.max(0, tipAmount) : 0
        if (normalizedTipAmount > 0) {
            if (!tipEmployee.trim()) {
                toast.error('نام کارمند برای انعام را وارد کنید')
                return
            }
            if (tipMethod === 'card' && !tipBankCardId) {
                toast.error('برای انعام کارتی، کارت بانکی را انتخاب کنید')
                return
            }
        }

        setIsProcessing(true)

        try {
            const shift = await shiftService.getOpenShift()
            if (!shift) {
                toast.error('هیچ شیفت بازی وجود ندارد')
                setIsProcessing(false)
                return
            }

            const invoice = await invoiceService.create({
                shift_id: shift.id!,
                user_id: 1,
                customer_id: customer?.id ?? undefined
            })

            if (!invoice) {
                setIsProcessing(false)
                return
            }

            for (const item of items) {
                const success = await invoiceService.addItem({
                    invoice_id: invoice.id,
                    product_id: item.id!,
                    product_name: item.name,
                    quantity: item.cartQuantity,
                    unit_price: item.sale_price,
                    discount: item.discount,
                    total: item.cartTotal,
                })

                if (!success) {
                    setIsProcessing(false)
                    return
                }
            }

            const paymentInputs: CreatePaymentInput[] = payments.map((p) => ({
                invoice_id: invoice.id,
                amount: p.amount,
                method: p.method,
                bank_card_id: p.bank_card_id,
                trace_number: p.trace_number || null,
                is_credit: p.method === 'credit' ? 1 : 0,
                customer_id: customer?.id ?? null,
                payment_purpose: 'new_invoice',
                check:
                    p.method === 'check'
                        ? {
                              check_number: p.check.check_number.trim(),
                              bank_name: p.check.bank_name.trim() || null,
                              registered_date: p.check.registered_date,
                              due_date: p.check.due_date,
                              notes: p.check.notes.trim() || null,
                          }
                        : undefined,
            }))

            const completeSuccess = await invoiceService.complete({
                invoice_id: invoice.id,
                totals: {
                    subtotal: subtotalAmount,
                    discount: totalDiscount,
                    total: totalAmount,
                },
                payments: paymentInputs,
                tips:
                    normalizedTipAmount > 0
                        ? [
                              {
                                  employee_name: tipEmployee.trim(),
                                  amount: normalizedTipAmount,
                                  method: tipMethod,
                                  bank_card_id: tipMethod === 'card' ? tipBankCardId : null,
                                  pay_immediately: tipPaidImmediately,
                              },
                          ]
                        : undefined,
            })

            if (completeSuccess) {
                logger.success(`Invoice ${invoice.invoice_number} completed`)
                toast.success(`فاکتور ${invoice.invoice_number} با موفقیت ثبت شد`)
                if (creditAmount > 0) {
                    toast.info(`مبلغ ${formatPrice(creditAmount)} تومان به بدهی ${customer?.name} اضافه شد`)
                }
                if (checkPayments.length > 0) {
                    toast.info(`چک‌ها برای ${customer?.name} در لیست چک‌ها ثبت شد`)
                }
                if (normalizedTipAmount > 0 && !tipPaidImmediately) {
                    toast.info(
                        `انعام ${formatPrice(normalizedTipAmount)} تومانی در آورده‌های شیفت ثبت و برای پرداخت به ${tipEmployee.trim()} نگهداری می‌شود`
                    )
                }
                onComplete()
            }
        } catch (error) {
            logger.error('Failed to complete payment', error)
            toast.error('خطا در ثبت فاکتور')
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>ثبت پرداخت</DialogTitle>
                        <DialogDescription>
                            روش‌های پرداخت را مشخص کنید و فاکتور را نهایی کنید
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        {/* Summary */}
                        <div className="space-y-2 p-4 bg-muted rounded-lg">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">جمع کل:</span>
                                <span>{formatPrice(subtotalAmount)}</span>
                            </div>
                            {totalDiscount > 0 && (
                                <div className="flex justify-between text-sm text-destructive">
                                    <span>تخفیف:</span>
                                    <span>-{formatPrice(totalDiscount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between font-bold border-t pt-2">
                                <span>مبلغ فاکتور:</span>
                                <span className="text-xl text-primary">{formatPrice(totalAmount)}</span>
                            </div>
                            {tipAmount > 0 && (
                                <div className="flex justify-between text-sm text-amber-700">
                                    <span>انعام کارکنان (جدا از فاکتور):</span>
                                    <span>+{formatPrice(tipAmount)}</span>
                                </div>
                            )}
                        </div>

                        {/* Customer Selection */}
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">
                                    {customer ? customer.name : 'بدون مشتری'}
                                </span>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowCustomerSelect(true)}
                            >
                                {customer ? 'تغییر' : 'انتخاب'}
                            </Button>
                        </div>

                        {/* Employee Tip */}
                        <div className="space-y-3 rounded-lg border border-dashed border-amber-300 bg-amber-50/40 p-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm font-semibold">انعام کارکنان (اختیاری)</Label>
                                <span className="text-[11px] text-muted-foreground">
                                    مبلغ انعام جدا از مبلغ فاکتور دریافت می‌شود
                                </span>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="tip-employee" className="text-xs">
                                        نام کارمند
                                    </Label>
                                    <Input
                                        id="tip-employee"
                                        value={tipEmployee}
                                        onChange={(e) => setTipEmployee(e.target.value)}
                                        placeholder="مثلاً علی"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="tip-amount" className="text-xs">
                                        مبلغ انعام (تومان)
                                    </Label>
                                    <Input
                                        id="tip-amount"
                                        type="number"
                                        min={0}
                                        value={tipAmount || ''}
                                        onChange={(e) => setTipAmount(Number(e.target.value))}
                                        placeholder="۰"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs">روش دریافت انعام</Label>
                                    <Select
                                        value={tipMethod}
                                        onValueChange={(value) =>
                                            setTipMethod(value as 'cash' | 'card')
                                        }
                                        disabled={tipAmount <= 0}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="cash">نقدی</SelectItem>
                                            <SelectItem value="card">کارت بانکی</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            {tipAmount > 0 && tipMethod === 'card' && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs">کارت بانکی برای انعام</Label>
                                    <Select
                                        value={tipBankCardId?.toString() || ''}
                                        onValueChange={(value) =>
                                            setTipBankCardId(Number(value))
                                        }
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue placeholder="انتخاب کارت" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {bankCards.map((card) => (
                                                <SelectItem key={card.id} value={card.id!.toString()}>
                                                    {card.bank_name} - {card.card_number.slice(-4)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                            {tipAmount > 0 && (
                                <div className="flex items-start gap-2">
                                    <Checkbox
                                        id="tip-paid-immediately"
                                        checked={tipPaidImmediately}
                                        onCheckedChange={(checked) =>
                                            setTipPaidImmediately(checked === true)
                                        }
                                    />
                                    <div className="space-y-0.5">
                                        <Label
                                            htmlFor="tip-paid-immediately"
                                            className="cursor-pointer text-xs font-medium"
                                        >
                                            انعام در همین شیفت به کارمند پرداخت می‌شود
                                        </Label>
                                        <p className="text-[11px] text-muted-foreground">
                                            اگر تیک نخورد، انعام در آورده‌های شیفت ثبت و تا زمان
                                            پرداخت به عنوان بدهی انعام نگهداری می‌شود.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Payment Rows */}
                        <div className="space-y-3">
                            <Label>روش‌های پرداخت فاکتور</Label>
                            {payments.map((payment) => (
                                <div key={payment.id} className="space-y-2 rounded-lg border p-3">
                                    <div className="flex flex-wrap items-end gap-2">
                                        <div className="min-w-[130px] flex-1 space-y-2">
                                            <Label className="text-xs">روش</Label>
                                            <Select
                                                value={payment.method}
                                                onValueChange={(value) =>
                                                    handleUpdatePayment(payment.id, 'method', value as PaymentMethod)
                                                }
                                            >
                                                <SelectTrigger className="h-9">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="cash">
                                                        <div className="flex items-center gap-2">
                                                            <Banknote className="h-4 w-4" />
                                                            نقدی
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="card">
                                                        <div className="flex items-center gap-2">
                                                            <CreditCard className="h-4 w-4" />
                                                            کارت بانکی
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="check">
                                                        <div className="flex items-center gap-2">
                                                            <FileText className="h-4 w-4" />
                                                            چک
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="credit">
                                                        <div className="flex items-center gap-2">
                                                            <User className="h-4 w-4" />
                                                            نسیه
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="transfer">
                                                        <div className="flex items-center gap-2">
                                                            <Landmark className="h-4 w-4" />
                                                            انتقال وجه
                                                        </div>
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="min-w-[120px] flex-1 space-y-2">
                                            <Label className="text-xs">مبلغ</Label>
                                            <Input
                                                type="number"
                                                value={payment.amount}
                                                onChange={(e) =>
                                                    handleUpdatePayment(payment.id, 'amount', Number(e.target.value))
                                                }
                                                className="h-9"
                                            />
                                        </div>

                                        {payment.method === 'card' && (
                                            <div className="min-w-[140px] flex-1 space-y-2">
                                                <Label className="text-xs">کارت بانکی</Label>
                                                <Select
                                                    value={payment.bank_card_id?.toString() || ''}
                                                    onValueChange={(value) =>
                                                        handleUpdatePayment(payment.id, 'bank_card_id', Number(value))
                                                    }
                                                >
                                                    <SelectTrigger className="h-9">
                                                        <SelectValue placeholder="انتخاب کارت" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {bankCards.map((card) => (
                                                            <SelectItem key={card.id} value={card.id!.toString()}>
                                                                {card.bank_name} - {card.card_number.slice(-4)}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        {payments.length > 1 && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-9 w-9 text-destructive"
                                                onClick={() => handleRemovePayment(payment.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>

                                    {payment.method === 'check' && (
                                        <CheckFields
                                            value={payment.check}
                                            onChange={(value) =>
                                                handleUpdatePayment(payment.id, 'check', value)
                                            }
                                            compact
                                        />
                                    )}
                                </div>
                            ))}

                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full"
                                onClick={handleAddPayment}
                            >
                                <Plus className="ml-2 h-4 w-4" />
                                افزودن روش پرداخت دیگر
                            </Button>
                        </div>

                        {/* Payment Summary */}
                        <div className="space-y-2 p-3 bg-muted rounded-lg">
                            <div className="flex justify-between text-sm">
                                <span>مجموع پرداختی:</span>
                                <span className="font-medium">{formatPrice(totalPaid)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span>باقی‌مانده فاکتور:</span>
                                <span className={remainingAmount > 0 ? 'text-destructive font-bold' : 'text-green-600 font-bold'}>
                                    {formatPrice(remainingAmount)}
                                </span>
                            </div>
                            {tipAmount > 0 && (
                                <div className="flex justify-between border-t pt-2 text-sm font-bold">
                                    <span>مجموع دریافتی از مشتری (با انعام):</span>
                                    <span className="text-amber-700">
                                        {formatPrice(totalAmount + tipAmount)} تومان
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                            انصراف
                        </Button>
                        <Button onClick={handleComplete} disabled={isProcessing}>
                            {isProcessing ? 'در حال ثبت...' : 'ثبت نهایی فاکتور'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <CustomerSelect
                isOpen={showCustomerSelect}
                onClose={() => setShowCustomerSelect(false)}
                onSelect={(selectedCustomer) => { setCustomer(selectedCustomer); onCustomerChange?.(selectedCustomer) }}
            />
        </>
    )
}