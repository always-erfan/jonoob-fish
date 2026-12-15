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
import { creditService } from '@/services/credit.service'
import { useShiftStore } from '@/stores/shiftStore'
import type { CreditInvoiceInfo, PaymentMethod } from 'src/shared/types'
import { CreditCard, Banknote, Landmark } from 'lucide-react'

interface SettlementModalProps {
    isOpen: boolean
    onClose: () => void
    customerId: number
    customerName: string
    onSuccess: () => void
}

export function SettlementModal({
    isOpen,
    onClose,
    customerId,
    customerName,
    onSuccess
}: SettlementModalProps) {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [invoices, setInvoices] = useState<CreditInvoiceInfo[]>([])
    const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<number[]>([])
    const [amount, setAmount] = useState<number>(0)
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
    const [bankCardId, setBankCardId] = useState<number | null>(null)
    const [bankCards, setBankCards] = useState<any[]>([])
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
        .filter(inv => selectedInvoiceIds.includes(inv.invoice_id))
        .reduce((sum, inv) => sum + inv.remaining, 0)

    const handleSelectAll = () => {
        if (selectedInvoiceIds.length === invoices.length) {
            setSelectedInvoiceIds([])
            setAmount(0)
        } else {
            const allIds = invoices.map(inv => inv.invoice_id)
            setSelectedInvoiceIds(allIds)
            setAmount(totalOutstanding)
        }
    }

    const handleSelectInvoice = (invoiceId: number) => {
        const isSelected = selectedInvoiceIds.includes(invoiceId)
        if (isSelected) {
            setSelectedInvoiceIds(selectedInvoiceIds.filter(id => id !== invoiceId))
            const invoice = invoices.find(inv => inv.invoice_id === invoiceId)
            if (invoice) {
                setAmount(Math.max(0, amount - invoice.remaining))
            }
        } else {
            setSelectedInvoiceIds([...selectedInvoiceIds, invoiceId])
            const invoice = invoices.find(inv => inv.invoice_id === invoiceId)
            if (invoice) {
                setAmount(Math.min(totalOutstanding, amount + invoice.remaining))
            }
        }
    }


    const handleSubmit = async () => {
        if (!currentShift) {
            alert('هیچ شیفت بازی وجود ندارد')
            return
        }

        if (amount <= 0) {
            alert('مبلغ پرداختی باید بیشتر از صفر باشد')
            return
        }

        if (amount > totalOutstanding) {
            alert('مبلغ پرداختی نمی‌تواند بیشتر از کل بدهی باشد')
            return
        }

        if (paymentMethod === 'credit') {
            alert('نمی‌توانید بدهی را با نسیه تسویه کنید')
            return
        }

        setIsProcessing(true)

        const success = await creditService.receivePayment({
            customer_id: customerId,
            amount,
            shift_id: currentShift.id!,
            user_id: currentShift.user_id,
            method: paymentMethod as 'cash' | 'card' | 'transfer', // Type narrowing
            bank_card_id: paymentMethod === 'card' ? bankCardId ?? undefined : undefined,
            target_invoice_ids: selectedInvoiceIds.length > 0 ? selectedInvoiceIds : undefined
        })

        setIsProcessing(false)

        if (success) {
            onSuccess()
            onClose()
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>پرداخت بدهی - {customerName}</DialogTitle>
                    <DialogDescription>
                        فاکتورهای مورد نظر را انتخاب و مبلغ پرداختی را مشخص کنید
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
                            >
                                {selectedInvoiceIds.length === invoices.length ? 'لغو انتخاب همه' : 'انتخاب همه'}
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
                                                checked={selectedInvoiceIds.includes(invoice.invoice_id)}
                                                onCheckedChange={() => handleSelectInvoice(invoice.invoice_id)}
                                            />
                                            <label
                                                htmlFor={`invoice-${invoice.invoice_id}`}
                                                className="flex-1 flex items-center justify-between cursor-pointer"
                                            >
                                                <div className="flex flex-col">
                                                    <span className="font-mono text-sm">{invoice.invoice_number}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {new Date(invoice.created_at).toLocaleDateString('fa-IR')}
                                                    </span>
                                                </div>
                                                <div className="text-left">
                                                    <div className="text-sm font-medium">
                                                        {invoice.remaining.toLocaleString()} تومان
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        از {invoice.total.toLocaleString()}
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
                            max={totalOutstanding}
                        />
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>مبلغ انتخاب شده: {selectedTotal.toLocaleString()} تومان</span>
                            <span>کل بدهی: {totalOutstanding.toLocaleString()} تومان</span>
                        </div>
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-2">
                        <Label>روش پرداخت</Label>
                        <Select
                            value={paymentMethod}
                            onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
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
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                        انصراف
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isProcessing || amount <= 0}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        {isProcessing ? 'در حال ثبت...' : 'ثبت پرداخت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}