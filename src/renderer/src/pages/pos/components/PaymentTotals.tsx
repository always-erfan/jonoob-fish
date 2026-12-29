import { formatPrice } from '@/libs/format'

interface PaymentTotalsProps {
    totalPaid: number
    remainingAmount: number
    totalAmount: number
    tipAmount: number
}

export function PaymentTotals({
    totalPaid,
    remainingAmount,
    totalAmount,
    tipAmount,
}: PaymentTotalsProps) {
    return (
        <div className="space-y-2 p-3 bg-muted rounded-lg">
            <div className="flex justify-between text-sm">
                <span>مجموع پرداختی:</span>
                <span className="font-medium">{formatPrice(totalPaid)}</span>
            </div>
            <div className="flex justify-between text-sm">
                <span>باقی‌مانده فاکتور:</span>
                <span
                    className={
                        remainingAmount > 0
                            ? 'text-destructive font-bold'
                            : 'text-green-600 font-bold'
                    }
                >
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
    )
}
