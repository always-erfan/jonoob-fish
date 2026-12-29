import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'

interface AdditionRowProps {
    label: string
    value: number
}

function AdditionRow({ label, value }: AdditionRowProps) {
    return (
        <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-green-600">+{formatPrice(value)}</span>
        </div>
    )
}

export function AdditionsSummary({ report }: { report: ShiftReport }) {
    const a = report.scale_breakdown.additions
    return (
        <div className="space-y-1 pr-4">
            <AdditionRow label="فروش متفرقه:" value={a.miscellaneous_sales} />
            <AdditionRow label="وصول مطالبات (نسیه و چک):" value={a.settlements} />
            <AdditionRow label="فروش بدون پرینت:" value={a.non_printed_sales} />
            {a.non_weighted_sales > 0 && (
                <AdditionRow label="فروش اقلام بدون وزن:" value={a.non_weighted_sales} />
            )}
            {a.tips_collected > 0 && (
                <AdditionRow label="انعام کارکنان دریافتی:" value={a.tips_collected} />
            )}
            <div className="flex justify-between border-t pt-2 mt-2">
                <span className="font-bold">جمع اضافات:</span>
                <span className="font-bold text-green-600">
                    +{formatPrice(report.scale_breakdown.total_additions)} تومان
                </span>
            </div>
        </div>
    )
}
