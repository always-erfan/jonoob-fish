import type { ShiftReport } from 'src/shared/types'
import { formatPriceOrDash, paymentMethodLabels } from '../helpers'
import { SummaryRow } from './SummaryRow'

type TipSummary = ShiftReport['tip_summary']

function TipCollectedItems({ items }: { items: TipSummary['collected_items'] }) {
    if (items.length === 0) return null
    return (
        <div className="mt-3 border-t pt-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">انعام‌های دریافتی</p>
            <div className="space-y-1 text-sm">
                {items.map((tip) => (
                    <div key={`collected-${tip.tip_id}`} className="flex justify-between gap-2">
                        <span>
                            {tip.employee_name}
                            {tip.invoice_number ? ` • ${tip.invoice_number}` : ''}
                            {' • '}
                            {paymentMethodLabels[tip.method] ?? tip.method}
                        </span>
                        <span>{formatPriceOrDash(tip.amount)} تومان</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

function TipPayoutItems({ items }: { items: TipSummary['payout_items'] }) {
    if (items.length === 0) return null
    return (
        <div className="mt-3 border-t pt-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">پرداخت‌های انعام</p>
            <div className="space-y-1 text-sm">
                {items.map((payout) => (
                    <div key={`payout-${payout.payout_id}`} className="flex justify-between gap-2">
                        <span>
                            {payout.employee_name}
                            {' • '}
                            {payout.is_previous_shift ? 'نسیه از انعام قبل' : 'انعام همین شیفت'}
                        </span>
                        <span>{formatPriceOrDash(payout.amount)} تومان</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function TipSummaryCard({ report }: { report: ShiftReport | null }) {
    const tip = report?.tip_summary
    const tipsPaid = report?.scale_breakdown.deductions.tips_paid ?? 0
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-semibold">انعام کارکنان</h3>
            <div className="space-y-2 text-sm">
                <SummaryRow
                    label="انعام دریافتی شیفت"
                    value={`${formatPriceOrDash(tip?.collected_total ?? 0)} تومان`}
                />
                <SummaryRow
                    label="نقدی / کارتی"
                    value={`${formatPriceOrDash(tip?.collected_cash ?? 0)} / ${formatPriceOrDash(tip?.collected_card ?? 0)}`}
                />
                <SummaryRow
                    label="پرداخت انعام همین شیفت"
                    value={`${formatPriceOrDash(tipsPaid)} تومان`}
                />
                <SummaryRow
                    label="نسیه از انعام قبل"
                    value={`${formatPriceOrDash(tip?.paid_from_previous ?? 0)} تومان`}
                    valueClassName="text-destructive"
                />
                <SummaryRow
                    className="border-t pt-2"
                    label="جمع پرداخت انعام"
                    value={`${formatPriceOrDash(tip?.paid_total ?? 0)} تومان`}
                    valueClassName="font-semibold"
                />
            </div>
            <TipCollectedItems items={tip?.collected_items ?? []} />
            <TipPayoutItems items={tip?.payout_items ?? []} />
        </div>
    )
}
