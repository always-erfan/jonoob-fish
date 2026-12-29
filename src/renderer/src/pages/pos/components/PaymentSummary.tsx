import { formatPrice } from '@/libs/format'

interface PaymentSummaryProps {
    subtotalAmount: number
    totalDiscount: number
    totalAmount: number
    tipAmount: number
}

export function PaymentSummary({
    subtotalAmount,
    totalDiscount,
    totalAmount,
    tipAmount,
}: PaymentSummaryProps) {
    return (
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
    )
}
