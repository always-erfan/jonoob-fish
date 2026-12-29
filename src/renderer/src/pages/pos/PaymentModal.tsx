import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCartStore } from '@/stores/cartStore'
import { CustomerSelect } from './CustomerSelect'
import type { Customer } from 'src/shared/types'
import { usePaymentForm } from './hooks/usePaymentForm'
import { usePaymentProcessor } from './hooks/usePaymentProcessor'
import { PaymentModalBody } from './components/PaymentModalBody'

interface PaymentModalProps {
    isOpen: boolean
    onClose: () => void
    onComplete: () => void
    initialCustomer?: Customer | null
    onCustomerChange?: (customer: Customer | null) => void
}

export function PaymentModal({
    isOpen,
    onClose,
    onComplete,
    initialCustomer = null,
    onCustomerChange,
}: PaymentModalProps) {
    const { items, totalAmount, subtotalAmount, totalDiscount } = useCartStore()
    const form = usePaymentForm({ initialCustomer, totalAmount, onCustomerChange })
    const { isProcessing, handleComplete } = usePaymentProcessor({
        ...form,
        items,
        totalAmount,
        subtotalAmount,
        totalDiscount,
        onComplete,
    })

    const totalPaid = form.payments.reduce((sum, p) => sum + p.amount, 0)
    const remainingAmount = totalAmount - totalPaid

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

                    <PaymentModalBody
                        form={form}
                        subtotalAmount={subtotalAmount}
                        totalDiscount={totalDiscount}
                        totalAmount={totalAmount}
                        totalPaid={totalPaid}
                        remainingAmount={remainingAmount}
                    />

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
                isOpen={form.showCustomerSelect}
                onClose={() => form.setShowCustomerSelect(false)}
                onSelect={form.handleCustomerSelected}
            />
        </>
    )
}
