import { CheckCircle2, HandCoins, Wallet } from 'lucide-react'
import { StatCard } from '@/components/common/StatCard'
import { formatPrice } from '@/libs/format'
import { useTips } from '../context/TipsContext'

export function TipSummaryCards() {
    const { overview } = useTips()
    const currentSummary = overview?.current_shift ?? null
    const outstandingTotal = formatPrice(overview?.outstanding_total ?? 0)
    const collectedTotal = formatPrice(currentSummary?.collected_total ?? 0)
    const paidTotal = formatPrice(currentSummary?.paid_total ?? 0)
    const collectedBreakdown = `نقدی: ${formatPrice(
        currentSummary?.collected_cash ?? 0
    )} • کارتی: ${formatPrice(currentSummary?.collected_card ?? 0)}`
    const paidFromPrevious = `از انعام قبل: ${formatPrice(
        currentSummary?.paid_from_previous ?? 0
    )} تومان`

    return (
        <div className="grid gap-3 md:grid-cols-3">
            <StatCard
                label="مجموع بدهی انعام پرداخت‌نشده"
                icon={<Wallet className="h-4 w-4" />}
                tone="bg-muted text-muted-foreground"
                value={<span className="text-destructive">{outstandingTotal} تومان</span>}
                hint="باید در شیفت‌های بعدی به کارکنان پرداخت شود"
            />
            <StatCard
                label="انعام دریافتی شیفت فعلی"
                icon={<HandCoins className="h-4 w-4" />}
                tone="bg-muted text-muted-foreground"
                value={<span className="text-green-600">{collectedTotal} تومان</span>}
                hint={collectedBreakdown}
            />
            <StatCard
                label="پرداخت‌شده در شیفت فعلی"
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="bg-muted text-muted-foreground"
                value={`${paidTotal} تومان`}
                hint={paidFromPrevious}
            />
        </div>
    )
}
