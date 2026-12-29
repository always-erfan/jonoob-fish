import { TrendingDown } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'

interface DeductionRowProps {
    label: string
    value: number
}

function DeductionRow({ label, value }: DeductionRowProps) {
    return (
        <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-destructive">-{formatPrice(value)}</span>
        </div>
    )
}

export function DeductionsBreakdown({ report }: { report: ShiftReport }) {
    const d = report.scale_breakdown.deductions
    return (
        <div className="space-y-2">
            <h4 className="font-semibold text-destructive flex items-center gap-2">
                <TrendingDown className="h-4 w-4" />
                کسورات:
            </h4>
            <div className="space-y-1 pr-4">
                <DeductionRow label="مبلغ کل کارتخوان‌ها:" value={d.card_payments} />
                {d.transfer_payments > 0 && (
                    <DeductionRow label="انتقال وجه:" value={d.transfer_payments} />
                )}
                {d.mixed_payments > 0 && (
                    <DeductionRow label="پرداخت ترکیبی:" value={d.mixed_payments} />
                )}
                {d.check_payments > 0 && (
                    <DeductionRow
                        label="چک‌های فروش و وصول‌شده:"
                        value={d.check_payments}
                    />
                )}
                <DeductionRow label="برگشتی‌ها:" value={d.voided_invoices} />
                <DeductionRow label="هزینه‌ها:" value={d.expenses} />
                <DeductionRow label="نسیه چاپ شده:" value={d.credit_sales} />
                <DeductionRow label="تخفیف‌ها و بن:" value={d.discounts} />
                {d.tips_paid > 0 && (
                    <DeductionRow label="پرداخت انعام همین شیفت:" value={d.tips_paid} />
                )}
                {d.previous_tips_paid > 0 && (
                    <DeductionRow label="نسیه از انعام قبل:" value={d.previous_tips_paid} />
                )}
                <div className="flex justify-between border-t pt-2 mt-2">
                    <span className="font-bold">جمع کسورات:</span>
                    <span className="font-bold text-destructive">
                        -{formatPrice(report.scale_breakdown.total_deductions)} تومان
                    </span>
                </div>
            </div>
        </div>
    )
}
