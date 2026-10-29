import { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useCartStore } from '@/stores/cartStore'
import { invoiceService } from '@/services/invoice.service'
import { shiftService } from '@/services/shift.service'
import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import { CreditCard, Banknote, User } from 'lucide-react'

interface PaymentModalProps {
    isOpen: boolean
    onClose: () => void
    onComplete: () => void
}

export function PaymentModal({ isOpen, onClose, onComplete }: PaymentModalProps) {
    const { items, totalAmount } = useCartStore()
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'credit'>('cash')
    const [isProcessing, setIsProcessing] = useState(false)

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const handleComplete = async () => {
        setIsProcessing(true)

        try {
            // Get current shift
            const shift = await shiftService.getOpenShift()
            if (!shift) {
                toast.error('هیچ شیفت بازی وجود ندارد')
                setIsProcessing(false)
                return
            }

            // Create invoice
            const invoice = await invoiceService.create({
                shift_id: shift.id!,
                user_id: 1, // TODO: Get from auth store
                customer_id: undefined, // TODO: Add customer selection
            })

            if (!invoice) {
                setIsProcessing(false)
                return
            }

            // Add items to invoice
            for (const item of items) {
                const success = await invoiceService.addItem({
                    invoice_id: invoice.id,
                    product_id: item.id!,
                    product_name: item.name,
                    quantity: item.cartQuantity,
                    unit_price: item.sale_price,
                    discount: 0,
                    total: item.cartTotal,
                })

                if (!success) {
                    setIsProcessing(false)
                    return
                }
            }

            // Complete invoice
            const completeSuccess = await invoiceService.complete({
                invoice_id: invoice.id,
                totals: {
                    subtotal: totalAmount,
                    discount: 0,
                    total: totalAmount,
                },
                payments: [
                    {
                        invoice_id: invoice.id,
                        amount: totalAmount,
                        method: paymentMethod,
                        is_credit: paymentMethod === 'credit' ? 1 : 0,
                    },
                ],
            })

            if (completeSuccess) {
                logger.success(`Invoice ${invoice.invoice_number} completed`)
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
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>ثبت پرداخت</DialogTitle>
                    <DialogDescription>
                        روش پرداخت را انتخاب کنید و فاکتور را نهایی کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Total Amount */}
                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                        <span className="font-medium">مبلغ کل:</span>
                        <span className="text-2xl font-bold text-primary">{formatPrice(totalAmount)}</span>
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-2">
                        <Label>روش پرداخت</Label>
                        <RadioGroup
                            value={paymentMethod}
                            onValueChange={(value) => setPaymentMethod(value as any)}
                        >
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <RadioGroupItem value="cash" id="cash" />
                                <Label htmlFor="cash" className="flex items-center gap-2 cursor-pointer">
                                    <Banknote className="h-4 w-4" />
                                    نقدی
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <RadioGroupItem value="card" id="card" />
                                <Label htmlFor="card" className="flex items-center gap-2 cursor-pointer">
                                    <CreditCard className="h-4 w-4" />
                                    کارت بانکی
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <RadioGroupItem value="credit" id="credit" />
                                <Label htmlFor="credit" className="flex items-center gap-2 cursor-pointer">
                                    <User className="h-4 w-4" />
                                    نسیه
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                        انصراف
                    </Button>
                    <Button onClick={handleComplete} disabled={isProcessing}>
                        {isProcessing ? 'در حال ثبت...' : 'ثبت فاکتور'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}