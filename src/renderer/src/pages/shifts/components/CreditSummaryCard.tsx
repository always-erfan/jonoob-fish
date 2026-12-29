import type { ShiftReport } from 'src/shared/types'
import { formatPriceOrDash, paymentMethodLabels } from '../helpers'
import { SummaryRow } from './SummaryRow'

export function CreditSummaryCard({ report }: { report: ShiftReport | null }) {
    const settlements = report?.settlements
    const payments = settlements?.payments ?? []
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-semibold">نسیه، چک و وصول مطالبات</h3>
            <div className="space-y-2 text-sm">
                <SummaryRow
                    label="فروش نسیه"
                    value={`${formatPriceOrDash(report?.credit_summary.total_credit_sales ?? 0)} تومان`}
                />
                <SummaryRow
                    label="فروش چکی"
                    value={`${formatPriceOrDash(report?.check_summary.total_check_sales ?? 0)} تومان`}
                />
                <SummaryRow
                    label="چک‌های وصول‌شده"
                    value={`${formatPriceOrDash(report?.check_summary.total_check_settled ?? 0)} تومان`}
                />
                <SummaryRow
                    label="وصول مطالبات (نسیه و چک)"
                    value={`${formatPriceOrDash(settlements?.total_amount ?? 0)} تومان`}
                />
                <SummaryRow
                    className="border-t pt-2"
                    label="نسیه باقی‌مانده"
                    value={`${formatPriceOrDash(report?.credit_summary.outstanding_credit ?? 0)} تومان`}
                />
            </div>
            {settlements && payments.length > 0 && (
                <div className="mt-3 border-t pt-3">
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">
                        جزئیات وصول مطالبات
                    </p>
                    <div className="space-y-1 text-sm">
                        {payments.map((payment) => (
                            <div
                                key={`${payment.source ?? 'credit'}-${payment.payment_id}`}
                                className="flex justify-between gap-2"
                            >
                                <span>
                                    {payment.customer_name} (
                                    {payment.source === 'check'
                                        ? `چک ${payment.check_number ?? ''}`
                                        : paymentMethodLabels[payment.method] ?? payment.method}
                                    )
                                </span>
                                <span>{formatPriceOrDash(payment.amount)} تومان</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
