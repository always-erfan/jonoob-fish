import type { ReactNode } from 'react'
import { StatCard } from '@/components/common/StatCard'
import { formatNumber } from '@/libs/format'
import type { Shift, ShiftReport } from 'src/shared/types'
import { formatPriceOrDash } from '../helpers'

interface ShiftSummaryStatsProps {
    shift: Shift
    report: ShiftReport | null
    difference: number | null
}

const differenceHint = (difference: number | null): string => {
    if (difference === null) return 'شیفت بسته نشده است'
    if (difference < 0) return 'کسری صندوق'
    if (difference > 0) return 'اضافی صندوق'
    return 'تراز'
}

const differenceTone = (difference: number | null): 'positive' | 'negative' | undefined => {
    if (difference === null || difference === 0) return undefined
    return difference < 0 ? 'negative' : 'positive'
}

function ToneValue({ tone, children }: { tone?: 'positive' | 'negative'; children: ReactNode }) {
    return (
        <span
            className={
                tone === 'positive'
                    ? 'text-green-600'
                    : tone === 'negative'
                        ? 'text-destructive'
                        : ''
            }
        >
            {children}
        </span>
    )
}

export function ShiftSummaryStats({ shift, report, difference }: ShiftSummaryStatsProps) {
    const closingCash =
        shift.closing_cash !== null && shift.closing_cash !== undefined
            ? `${formatPriceOrDash(shift.closing_cash)} تومان`
            : '-'

    return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
                label="فروش خالص"
                value={`${formatPriceOrDash(report?.sales_summary.net_sales ?? 0)} تومان`}
                hint={`${formatNumber(report?.sales_summary.total_invoices ?? 0)} فاکتور تکمیل‌شده`}
            />
            <StatCard
                label="دریافتی نقدی"
                value={`${formatPriceOrDash(report?.payment_summary.cash.total ?? 0)} تومان`}
                hint={`${formatNumber(report?.payment_summary.cash.count ?? 0)} پرداخت`}
            />
            <StatCard
                label="هزینه‌ها"
                value={`${formatPriceOrDash(report?.expense_summary.total ?? 0)} تومان`}
                hint={`${formatNumber(report?.expense_summary.count ?? 0)} مورد`}
            />
            <StatCard label="موجودی شمارش‌شده" value={closingCash} hint="هنگام بستن شیفت" />
            <StatCard
                label="اختلاف صندوق"
                value={
                    <ToneValue tone={differenceTone(difference)}>
                        {difference !== null
                            ? `${formatPriceOrDash(Math.abs(difference))} تومان`
                            : '-'}
                    </ToneValue>
                }
                hint={differenceHint(difference)}
            />
        </div>
    )
}
