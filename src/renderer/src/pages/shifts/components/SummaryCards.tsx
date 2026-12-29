import { Receipt, Wallet } from 'lucide-react'
import type { Shift, ShiftReport } from 'src/shared/types'
import { formatPriceOrDash, PAYMENT_METHODS, paymentMethodLabels } from '../helpers'
import { SummaryRow } from './SummaryRow'
import { formatNumber } from '@/libs/format'

export function SalesSummaryCard({ report }: { report: ShiftReport | null }) {
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Receipt className="h-4 w-4" />
                خلاصه فروش
            </h3>
            <div className="space-y-2 text-sm">
                <SummaryRow
                    label="فاکتورهای تکمیل‌شده"
                    value={formatNumber(report?.sales_summary.total_invoices ?? 0)}
                />
                <SummaryRow
                    label="فاکتورهای باطل‌شده"
                    value={formatNumber(report?.sales_summary.total_voided ?? 0)}
                />
                <SummaryRow
                    label="جمع جزء"
                    value={`${formatPriceOrDash(report?.sales_summary.subtotal ?? 0)} تومان`}
                />
                <SummaryRow
                    label="تخفیف"
                    value={`${formatPriceOrDash(report?.sales_summary.discount ?? 0)} تومان`}
                    valueClassName="text-destructive"
                />
                <SummaryRow
                    className="border-t pt-2 font-bold"
                    label="مبلغ خالص فروش"
                    labelClassName=""
                    value={`${formatPriceOrDash(report?.sales_summary.net_sales ?? 0)} تومان`}
                />
            </div>
        </div>
    )
}

export function PaymentSummaryCard({ report }: { report: ShiftReport | null }) {
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Wallet className="h-4 w-4" />
                تفکیک پرداخت‌ها
            </h3>
            <div className="space-y-2 text-sm">
                {PAYMENT_METHODS.map((method) => {
                    const summary = report?.payment_summary[method]
                    return (
                        <SummaryRow
                            key={method}
                            label={
                                <>
                                    {paymentMethodLabels[method]}
                                    {summary && summary.count > 0 && (
                                        <span className="mr-1 text-xs">
                                            ({formatNumber(summary.count)} مورد)
                                        </span>
                                    )}
                                </>
                            }
                            value={`${formatPriceOrDash(summary?.total ?? 0)} تومان`}
                        />
                    )
                })}
                <SummaryRow
                    className="border-t pt-2 font-bold"
                    label="جمع دریافتی"
                    labelClassName=""
                    value={`${formatPriceOrDash(report?.payment_summary.total_received ?? 0)} تومان`}
                />
            </div>
            {report && report.bank_card_summary.length > 0 && (
                <div className="mt-3 border-t pt-3">
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">کارت‌خوان‌ها</p>
                    <div className="space-y-1 text-sm">
                        {report.bank_card_summary.map((card) => (
                            <div key={card.bank_card_id} className="flex justify-between">
                                <span>
                                    {card.bank_name} • {formatNumber(card.count)} تراکنش
                                </span>
                                <span>{formatPriceOrDash(card.total)} تومان</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

export function CashReconciliationCard({
    shift,
    report,
}: {
    shift: Shift
    report: ShiftReport | null
}) {
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-semibold">تطبیق صندوق</h3>
            <div className="space-y-2 text-sm">
                <SummaryRow
                    label="موجودی اولیه"
                    value={`${formatPriceOrDash(report?.cash_reconciliation.opening_cash ?? shift.opening_cash)} تومان`}
                />
                <SummaryRow
                    label="دریافتی نقدی"
                    value={`+${formatPriceOrDash(report?.cash_reconciliation.cash_received ?? 0)} تومان`}
                    valueClassName="text-green-600"
                />
                <SummaryRow
                    label="هزینه‌های نقدی"
                    value={`-${formatPriceOrDash(report?.cash_reconciliation.cash_expenses ?? 0)} تومان`}
                    valueClassName="text-destructive"
                />
                <SummaryRow
                    className="border-t pt-2 font-bold"
                    label="موجودی مورد انتظار (گزارش)"
                    labelClassName=""
                    value={`${formatPriceOrDash(report?.cash_reconciliation.expected_cash ?? 0)} تومان`}
                />
                <SummaryRow
                    label="موجودی شمارش‌شده"
                    value={`${formatPriceOrDash(shift.closing_cash)} تومان`}
                />
                <SummaryRow
                    label="اختلاف (گزارش)"
                    value={`${formatPriceOrDash(report?.cash_reconciliation.difference)} تومان`}
                />
            </div>
        </div>
    )
}
