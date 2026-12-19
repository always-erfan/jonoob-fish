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
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    CheckFields,
    createEmptyCheckDetails,
    validateCheckDetails,
    type CheckDetailsValue,
} from '@/components/common/CheckFields'
import { creditService } from '@/services/credit.service'
import { useShiftStore } from '@/stores/shiftStore'
import type {
    BankCard,
    CreditInvoiceInfo,
    SettlementPaymentMethod,
} from 'src/shared/types'
import { CreditCard, Banknote, Landmark, FileText } from 'lucide-react'
import { toast } from 'sonner'

interface SettlementModalProps {
    isOpen: boolean
    onClose: () => void
    customerId: number
    customerName: string
    onSuccess: () => void
}

const formatPrice = (value: number) => new Intl.NumberFormat('fa-IR').format(value)

export function SettlementModal({
    isOpen,
    onClose,
    customerId,
    customerName,
    onSuccess,
}: SettlementModalProps) {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [invoices, setInvoices] = useState<CreditInvoiceInfo[]>([])
    const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<number[]>([])
    const [amount, setAmount] = useState<number>(0)
    const [paymentMethod, setPaymentMethod] = useState<SettlementPaymentMethod>('cash')
    const [bankCardId, setBankCardId] = useState<number | null>(null)
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [checkDetails, setCheckDetails] = useState<CheckDetailsValue>(createEmptyCheckDetails())
    const [isProcessing, setIsProcessing] = useState(false)

    useEffect(() => {
        if (isOpen && customerId) {
            loadCurrentShift()
            loadCreditInvoices()
            loadBankCards()
        }
    }, [isOpen, customerId])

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
            if (result.success && result.data) {
                setBankCards(result.data)
            }
        } catch (error) {
            console.error('Failed to load bank cards', error)
        }
    }

    const totalOutstanding = invoices.reduce((sum, inv) => sum + inv.remaining, 0)
    const selectedTotal = invoices
        .filter((inv) => selectedInvoiceIds.includes(inv.invoice_id))
        .reduce((sum, inv) => sum + inv.remaining, 0)
    const maxPayable = selectedInvoiceIds.length > 0 ? selectedTotal : totalOutstanding

    const handleSelectAll = () => {
        if (selectedInvoiceIds.length === invoices.length) {
            setSelectedInvoiceIds([])
            setAmount(0)
        } else {
            const allIds = invoices.map((inv) => inv.invoice_id)
            setSelectedInvoiceIds(allIds)
            setAmount(totalOutstanding)
        }
    }

    const handleSelectInvoice = (invoiceId: number) => {
        const isSelected = selectedInvoiceIds.includes(invoiceId)
        if (isSelected) {
            setSelectedInvoiceIds(selectedInvoiceIds.filter((id) => id !== invoiceId))
            const invoice = invoices.find((inv) => inv.invoice_id === invoiceId)
            if (invoice) {
                setAmount(Math.max(0, amount - invoice.remaining))
            }
        } else {
            setSelectedInvoiceIds([...selectedInvoiceIds, invoiceId])
            const invoice = invoices.find((inv) => inv.invoice_id === invoiceId)
            if (invoice) {
                setAmount(Math.min(totalOutstanding, amount + invoice.remaining))
            }
        }
    }

    const handleSubmit = async () => {
        if (!currentShift) {
            toast.error('هیچ شیفت بازی وجود ندارد')
            return
        }

        if (invoices.length === 0) {
            toast.error('فاکتور بدهکاری برای تسویه وجود ندارد')
            return
        }

        if (amount <= 0) {
            toast.error('مبلغ پرداختی باید بیشتر از صفر باشد')
            return
        }

        if (amount > maxPayable + 0.001) {
            toast.error(
                selectedInvoiceIds.length > 0
                    ? 'مبلغ پرداختی نمی‌تواند بیشتر از بدهی فاکتورهای انتخاب‌شده باشد'
                    : 'مبلغ پرداختی نمی‌تواند بیشتر از کل بدهی باشد'
            )
            return
        }

        if (paymentMethod === 'check') {
            const checkError = validateCheckDetails(checkDetails)
            if (checkError) {
                toast.error(checkError)
                return
            }
        }

        setIsProcessing(true)

        const success = await creditService.receivePayment({
            customer_id: customerId,
            amount,
            shift_id: currentShift.id!,
            user_id: currentShift.user_id,
            method: paymentMethod,
            bank_card_id: paymentMethod === 'card' ? bankCardId ?? undefined : undefined,
            check:
                paymentMethod === 'check'
                    ? {
                          check_number: checkDetails.check_number.trim(),
                          bank_name: checkDetails.bank_name.trim() || null,
                          registered_date: checkDetails.registered_date,
                          due_date: checkDetails.due_date,
                          notes: checkDetails.notes.trim() || null,
                      }
                    : undefined,
            target_invoice_ids:
                selectedInvoiceIds.length > 0 ? selectedInvoiceIds : undefined,
        })

        setIsProcessing(false)

        if (success) {
            onSuccess()
            onClose()
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>تسویه نسیه - {customerName}</DialogTitle>
                    <DialogDescription>
                        فاکتورهای بدهکار را انتخاب، روش پرداخت را مشخص و مبلغ را وارد کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Invoice Selection */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>فاکتورهای بدهکار</Label>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleSelectAll}
                                disabled={invoices.length === 0}
                            >
                                {selectedInvoiceIds.length === invoices.length &&
                                invoices.length > 0
                                    ? 'لغو انتخاب همه'
                                    : 'انتخاب همه'}
                            </Button>
                        </div>
                        <ScrollArea className="h-[200px] border rounded-md p-3">
                            {invoices.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    فاکتور بدهکاری وجود ندارد
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {invoices.map((invoice) => (
                                        <div
                                            key={invoice.invoice_id}
                                            className="flex items-center space-x-2 space-x-reverse p-2 border rounded-md hover:bg-muted/50"
                                        >
                                            <Checkbox
                                                id={`invoice-${invoice.invoice_id}`}
                                                checked={selectedInvoiceIds.includes(
                                                    invoice.invoice_id
                                                )}
                                                onCheckedChange={() =>
                                                    handleSelectInvoice(invoice.invoice_id)
                                                }
                                            />
                                            <label
                                                htmlFor={`invoice-${invoice.invoice_id}`}
                                                className="flex-1 flex items-center justify-between cursor-pointer"
                                            >
                                                <div className="flex flex-col">
                                                    <span className="font-mono text-sm">
                                                        {invoice.invoice_number}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {new Date(
                                                            invoice.created_at
                                                        ).toLocaleDateString('fa-IR')}
                                                    </span>
                                                </div>
                                                <div className="text-left">
                                                    <div className="text-sm font-medium">
                                                        {formatPrice(invoice.remaining)} تومان
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        از {formatPrice(invoice.total)} • پرداخت‌شده:{' '}
                                                        {formatPrice(invoice.paid)}
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>

                    {/* Payment Amount */}
                    <div className="space-y-2">
                        <Label htmlFor="amount">مبلغ پرداختی (تومان)</Label>
                        <Input
                            id="amount"
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(Number(e.target.value))}
                            min={0}
                            max={maxPayable}
                        />
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>مبلغ انتخاب شده: {formatPrice(selectedTotal)} تومان</span>
                            <span>کل بدهی: {formatPrice(totalOutstanding)} تومان</span>
                        </div>
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-2">
                        <Label>روش پرداخت</Label>
                        <Select
                            value={paymentMethod}
                            onValueChange={(value) =>
                                setPaymentMethod(value as SettlementPaymentMethod)
                            }
                        >
                            <SelectTrigger>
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
                                <SelectItem value="transfer">
                                    <div className="flex items-center gap-2">
                                        <Landmark className="h-4 w-4" />
                                        انتقال وجه
                                    </div>
                                </SelectItem>
                                <SelectItem value="check">
                                    <div className="flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        چک
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Bank Card Selection (if card payment) */}
                    {paymentMethod === 'card' && (
                        <div className="space-y-2">
                            <Label>کارت بانکی</Label>
                            <Select
                                value={bankCardId?.toString() || ''}
                                onValueChange={(value) => setBankCardId(Number(value))}
                            >
                                <SelectTrigger>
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

                    {/* Check Details (if check payment) */}
                    {paymentMethod === 'check' && (
                        <div className="space-y-2">
                            <Label>اطلاعات چک</Label>
                            <CheckFields
                                value={checkDetails}
                                onChange={setCheckDetails}
                                compact
                            />
                            <p className="text-xs text-muted-foreground">
                                چک تا زمان وصول در «لیست چک‌ها» به صورت در انتظار وصول ثبت می‌شود و
                                پس از ثبت وصول، مبلغ آن در آورده‌های شیفت لحاظ خواهد شد.
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                        انصراف
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isProcessing || amount <= 0 || invoices.length === 0}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        {isProcessing ? 'در حال ثبت...' : 'ثبت پرداخت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
