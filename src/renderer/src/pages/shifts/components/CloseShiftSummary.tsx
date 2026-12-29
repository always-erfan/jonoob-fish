import { formatPrice } from '@/libs/format'
import type { Shift, ShiftReport } from 'src/shared/types'

interface CloseShiftSummaryProps {
    shift: Shift
    report: ShiftReport | null
    expectedCash: number
    cashReceived: number
    cashExpenses: number
}

function SummaryLine({
    label,
    value,
    valueClassName = 'font-medium',
}: {
    label: string
    value: string
    valueClassName?: string
}) {
    return (
        <div className="flex justify-between text-sm">
            <span>{label}</span>
            <span className={valueClassName}>{value}</span>
        </div>
    )
}

export function CloseShiftSummary({
    shift,
    report,
    expectedCash,
    cashReceived,
    cashExpenses,
}: CloseShiftSummaryProps) {
    return (
        <div className="space-y-2 p-4 bg-muted rounded-lg">
            <SummaryLine label="موجودی اولیه:" value={formatPrice(shift.opening_cash)} />
            <SummaryLine
                label="دریافتی نقدی:"
                value={`+${formatPrice(cashReceived)}`}
                valueClassName="font-medium text-green-600"
            />
            <SummaryLine
                label="هزینه‌های نقدی:"
                value={`-${formatPrice(cashExpenses)}`}
                valueClassName="font-medium text-destructive"
            />
            {report && report.tip_summary.collected_total > 0 && (
                <SummaryLine
                    label="انعام دریافتی شیفت:"
                    value={`+${formatPrice(report.tip_summary.collected_total)}`}
                    valueClassName="font-medium text-amber-700"
                />
            )}
            {report && report.tip_summary.paid_from_previous > 0 && (
                <SummaryLine
                    label="نسیه از انعام قبل:"
                    value={`-${formatPrice(report.tip_summary.paid_from_previous)}`}
                    valueClassName="font-medium text-destructive"
                />
            )}
            <div className="border-t pt-2 flex justify-between font-bold">
                <span>موجودی مورد انتظار:</span>
                <span className="text-primary">{formatPrice(expectedCash)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
                موجودی مورد انتظار مطابق گزارش کامل پایان شیفت (شامل فروش ترازو، کسورات، آورده‌ها و
                انعام) محاسبه می‌شود.
            </p>
        </div>
    )
}
