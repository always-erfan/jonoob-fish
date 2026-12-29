import { formatNumber, formatPrice } from '@/libs/format'
import type { CheckSummary } from 'src/shared/types'

function SummaryCard({ label, value, hint, valueClassName }: { label: string; value: string; hint?: string; valueClassName?: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${valueClassName ?? ''}`}>{value}</p>
            {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
    )
}

export function ChecksSummaryCards({ summary }: { summary: CheckSummary | null }) {
    return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="در انتظار وصول" value={`${formatNumber(summary?.pending_count ?? 0)} فقره`} hint={`${formatPrice(summary?.pending_total ?? 0)} تومان`} valueClassName="text-amber-700" />
            <SummaryCard label="وصول‌شده" value={`${formatNumber(summary?.cleared_count ?? 0)} فقره`} hint={`${formatPrice(summary?.cleared_total ?? 0)} تومان`} valueClassName="text-green-700" />
            <SummaryCard label="برگشتی" value={`${formatNumber(summary?.bounced_count ?? 0)} فقره`} hint={`${formatPrice(summary?.bounced_total ?? 0)} تومان`} valueClassName="text-destructive" />
            <SummaryCard label="مجموع چک‌ها" value={`${formatNumber(summary?.total ?? 0)} فقره`} />
        </div>
    )
}
