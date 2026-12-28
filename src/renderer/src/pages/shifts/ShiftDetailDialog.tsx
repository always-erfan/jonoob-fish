import { Fragment, useEffect, useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import {
    Activity,
    ChevronDown,
    ChevronUp,
    FileText,
    Receipt,
    Wallet,
} from 'lucide-react'
import type { ShiftDetail, ShiftDetailInvoice } from 'src/shared/types'

interface ShiftDetailDialogProps {
    shiftId: number
    onClose: () => void
}

const formatNumber = (value: number) => new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatPrice = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '-'
    return formatNumber(value)
}

const formatQuantity = (value: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)

const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString('fa-IR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    })

const paymentMethodLabels: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت بانکی',
    credit: 'نسیه',
    transfer: 'انتقال وجه',
    mixed: 'ترکیبی',
    check: 'چک',
}

const saleTypeLabels: Record<string, string> = {
    normal: 'عادی',
    miscellaneous: 'متفرقه',
    non_printed: 'بدون پرینت',
}

const invoiceStatusLabels: Record<string, string> = {
    draft: 'پیش‌نویس',
    completed: 'تکمیل‌شده',
    voided: 'باطل‌شده',
}

const expenseCategoryLabels: Record<string, string> = {
    purchase: 'خرید',
    transport: 'حمل و نقل',
    maintenance: 'تعمیرات',
    utilities: 'آب و برق',
    other: 'سایر',
}

const activityActionLabels: Record<string, string> = {
    COMPLETE_INVOICE: 'ثبت فاکتور',
    VOID_INVOICE: 'ابطال فاکتور',
    DELETE_INVOICE: 'حذف فاکتور',
    EDIT_INVOICE: 'ویرایش فاکتور',
    CLEAR_CHECK: 'وصول چک',
    TIP_COLLECTED: 'ثبت انعام کارکنان',
    PAY_TIP: 'پرداخت انعام کارکنان',
}

function StatCard({
    label,
    value,
    hint,
    tone,
}: {
    label: string
    value: string
    hint?: string
    tone?: 'positive' | 'negative'
}) {
    return (
        <div className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
                className={`mt-1 text-lg font-bold ${tone === 'positive'
                    ? 'text-green-600'
                    : tone === 'negative'
                        ? 'text-destructive'
                        : ''
                    }`}
            >
                {value}
            </p>
            {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
    )
}

function InvoiceExpandedDetails({ invoice }: { invoice: ShiftDetailInvoice }) {
    return (
        <div className="space-y-3 py-1 text-right">
            <div>
                <h4 className="mb-2 text-sm font-semibold">اقلام فاکتور</h4>
                {invoice.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground">قلمی برای این فاکتور ثبت نشده است.</p>
                ) : (
                    <div className="space-y-1">
                        {invoice.items.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between gap-4 text-sm"
                            >
                                <span>
                                    {item.product_name} × {formatQuantity(item.quantity)}
                                    {item.discount > 0 && (
                                        <span className="mr-2 text-xs text-muted-foreground">
                                            (تخفیف {formatPrice(item.discount)})
                                        </span>
                                    )}
                                </span>
                                <span className="font-medium">{formatPrice(item.total)} تومان</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div>
                <h4 className="mb-2 text-sm font-semibold">پرداخت‌ها</h4>
                {invoice.payments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">پرداختی برای این فاکتور ثبت نشده است.</p>
                ) : (
                    <div className="space-y-1">
                        {invoice.payments.map((payment) => (
                            <div
                                key={payment.id}
                                className="flex items-center justify-between gap-4 text-sm"
                            >
                                <span>
                                    {paymentMethodLabels[payment.method] ?? payment.method}
                                    {payment.bank_card_name && (
                                        <span className="mr-2 text-xs text-muted-foreground">
                                            ({payment.bank_card_name})
                                        </span>
                                    )}
                                    {payment.card_number_masked && (
                                        <span className="mr-2 font-mono text-xs text-muted-foreground">
                                            {payment.card_number_masked}
                                        </span>
                                    )}
                                </span>
                                <span className="font-medium">{formatPrice(payment.amount)} تومان</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {invoice.notes && (
                <p className="text-xs text-muted-foreground">توضیحات: {invoice.notes}</p>
            )}
        </div>
    )
}

export function ShiftDetailDialog({ shiftId, onClose }: ShiftDetailDialogProps) {
    const [detail, setDetail] = useState<ShiftDetail | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [expandedInvoiceId, setExpandedInvoiceId] = useState<number | null>(null)

    useEffect(() => {
        let cancelled = false

        const loadDetails = async () => {
            setIsLoading(true)
            setError(null)
            setDetail(null)
            setExpandedInvoiceId(null)

            try {
                const data = await shiftService.getDetails(shiftId)
                if (cancelled) return
                if (!data) {
                    setError('امکان دریافت جزئیات شیفت وجود ندارد')
                    return
                }
                setDetail(data)
            } catch (err) {
                logger.error('Failed to load shift details', err)
                if (!cancelled) setError('خطا در دریافت جزئیات شیفت')
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadDetails()
        return () => {
            cancelled = true
        }
    }, [shiftId])

    const shift = detail?.shift
    const report = detail?.report
    const difference =
        shift && shift.closing_cash !== null && shift.closing_cash !== undefined
            && shift.expected_cash !== null && shift.expected_cash !== undefined
            ? shift.closing_cash - shift.expected_cash
            : null

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto" dir="rtl">
                <DialogHeader className="text-right sm:text-right">
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        جزئیات شیفت {shift?.id ? `#${shift.id}` : ''}
                    </DialogTitle>
                    <DialogDescription>
                        {shift
                            ? `${shift.type === 'morning' ? 'شیفت صبح' : 'شیفت عصر'} • ${formatDateTime(shift.start_time)}${shift.end_time ? ` تا ${formatDateTime(shift.end_time)}` : ' (در حال اجرا)'}`
                            : 'مشاهده گزارش و وقایع شیفت'}
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                        در حال بارگذاری جزئیات شیفت...
                    </div>
                ) : error ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                ) : detail && shift ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <Badge variant={shift.status === 'open' ? 'default' : 'secondary'}>
                                {shift.status === 'open' ? 'باز' : 'بسته'}
                            </Badge>
                            <span className="text-muted-foreground">
                                کاربر: {report?.user_name ?? 'نامشخص'}
                            </span>
                            <span className="text-muted-foreground">
                                موجودی اولیه: {formatPrice(shift.opening_cash)} تومان
                            </span>
                            {shift.expected_cash !== null && shift.expected_cash !== undefined && (
                                <span className="text-muted-foreground">
                                    موجودی مورد انتظار: {formatPrice(shift.expected_cash)} تومان
                                </span>
                            )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                            <StatCard
                                label="فروش خالص"
                                value={`${formatPrice(report?.sales_summary.net_sales ?? 0)} تومان`}
                                hint={`${formatNumber(report?.sales_summary.total_invoices ?? 0)} فاکتور تکمیل‌شده`}
                            />
                            <StatCard
                                label="دریافتی نقدی"
                                value={`${formatPrice(report?.payment_summary.cash.total ?? 0)} تومان`}
                                hint={`${formatNumber(report?.payment_summary.cash.count ?? 0)} پرداخت`}
                            />
                            <StatCard
                                label="هزینه‌ها"
                                value={`${formatPrice(report?.expense_summary.total ?? 0)} تومان`}
                                hint={`${formatNumber(report?.expense_summary.count ?? 0)} مورد`}
                            />
                            <StatCard
                                label="موجودی شمارش‌شده"
                                value={
                                    shift.closing_cash !== null && shift.closing_cash !== undefined
                                        ? `${formatPrice(shift.closing_cash)} تومان`
                                        : '-'
                                }
                                hint="هنگام بستن شیفت"
                            />
                            <StatCard
                                label="اختلاف صندوق"
                                value={
                                    difference !== null
                                        ? `${formatPrice(Math.abs(difference))} تومان`
                                        : '-'
                                }
                                hint={
                                    difference === null
                                        ? 'شیفت بسته نشده است'
                                        : difference < 0
                                            ? 'کسری صندوق'
                                            : difference > 0
                                                ? 'اضافی صندوق'
                                                : 'تراز'
                                }
                                tone={
                                    difference === null || difference === 0
                                        ? undefined
                                        : difference < 0
                                            ? 'negative'
                                            : 'positive'
                                }
                            />
                        </div>

                        <Tabs defaultValue="summary">
                            <TabsList className="grid w-full grid-cols-4">
                                <TabsTrigger value="summary">خلاصه</TabsTrigger>
                                <TabsTrigger value="invoices">
                                    فاکتورها ({formatNumber(detail.invoices.length)})
                                </TabsTrigger>
                                <TabsTrigger value="expenses">
                                    هزینه‌ها ({formatNumber(detail.expenses.length)})
                                </TabsTrigger>
                                <TabsTrigger value="activity">
                                    رویدادها ({formatNumber(detail.activity_logs.length)})
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="summary" className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 flex items-center gap-2 font-semibold">
                                            <Receipt className="h-4 w-4" />
                                            خلاصه فروش
                                        </h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">فاکتورهای تکمیل‌شده</span>
                                                <span>{formatNumber(report?.sales_summary.total_invoices ?? 0)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">فاکتورهای باطل‌شده</span>
                                                <span>{formatNumber(report?.sales_summary.total_voided ?? 0)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">جمع جزء</span>
                                                <span>{formatPrice(report?.sales_summary.subtotal ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">تخفیف</span>
                                                <span className="text-destructive">
                                                    {formatPrice(report?.sales_summary.discount ?? 0)} تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between border-t pt-2 font-bold">
                                                <span>مبلغ خالص فروش</span>
                                                <span>{formatPrice(report?.sales_summary.net_sales ?? 0)} تومان</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 flex items-center gap-2 font-semibold">
                                            <Wallet className="h-4 w-4" />
                                            تفکیک پرداخت‌ها
                                        </h3>
                                        <div className="space-y-2 text-sm">
                                            {(['cash', 'card', 'credit', 'transfer', 'mixed', 'check'] as const).map((method) => {
                                                const summary = report?.payment_summary[method]
                                                return (
                                                    <div key={method} className="flex justify-between">
                                                        <span className="text-muted-foreground">
                                                            {paymentMethodLabels[method]}
                                                            {summary && summary.count > 0 && (
                                                                <span className="mr-1 text-xs">
                                                                    ({formatNumber(summary.count)} مورد)
                                                                </span>
                                                            )}
                                                        </span>
                                                        <span>{formatPrice(summary?.total ?? 0)} تومان</span>
                                                    </div>
                                                )
                                            })}
                                            <div className="flex justify-between border-t pt-2 font-bold">
                                                <span>جمع دریافتی</span>
                                                <span>{formatPrice(report?.payment_summary.total_received ?? 0)} تومان</span>
                                            </div>
                                        </div>
                                        {report && report.bank_card_summary.length > 0 && (
                                            <div className="mt-3 border-t pt-3">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    کارت‌خوان‌ها
                                                </p>
                                                <div className="space-y-1 text-sm">
                                                    {report.bank_card_summary.map((card) => (
                                                        <div key={card.bank_card_id} className="flex justify-between">
                                                            <span>
                                                                {card.bank_name} • {formatNumber(card.count)} تراکنش
                                                            </span>
                                                            <span>{formatPrice(card.total)} تومان</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 font-semibold">تطبیق صندوق</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">موجودی اولیه</span>
                                                <span>{formatPrice(report?.cash_reconciliation.opening_cash ?? shift.opening_cash)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">دریافتی نقدی</span>
                                                <span className="text-green-600">
                                                    +{formatPrice(report?.cash_reconciliation.cash_received ?? 0)} تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">هزینه‌های نقدی</span>
                                                <span className="text-destructive">
                                                    -{formatPrice(report?.cash_reconciliation.cash_expenses ?? 0)} تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between border-t pt-2 font-bold">
                                                <span>موجودی مورد انتظار (گزارش)</span>
                                                <span>{formatPrice(report?.cash_reconciliation.expected_cash ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">موجودی شمارش‌شده</span>
                                                <span>{formatPrice(shift.closing_cash)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">اختلاف (گزارش)</span>
                                                <span>{formatPrice(report?.cash_reconciliation.difference)} تومان</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 font-semibold">انعام کارکنان</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    انعام دریافتی شیفت
                                                </span>
                                                <span>
                                                    {formatPrice(
                                                        report?.tip_summary.collected_total ?? 0
                                                    )}{' '}
                                                    تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    نقدی / کارتی
                                                </span>
                                                <span>
                                                    {formatPrice(
                                                        report?.tip_summary.collected_cash ?? 0
                                                    )}{' '}
                                                    /{' '}
                                                    {formatPrice(
                                                        report?.tip_summary.collected_card ?? 0
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    پرداخت انعام همین شیفت
                                                </span>
                                                <span>
                                                    {formatPrice(
                                                        report?.scale_breakdown.deductions
                                                            .tips_paid ?? 0
                                                    )}{' '}
                                                    تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    نسیه از انعام قبل
                                                </span>
                                                <span className="text-destructive">
                                                    {formatPrice(
                                                        report?.tip_summary.paid_from_previous ?? 0
                                                    )}{' '}
                                                    تومان
                                                </span>
                                            </div>
                                            <div className="flex justify-between border-t pt-2">
                                                <span className="text-muted-foreground">
                                                    جمع پرداخت انعام
                                                </span>
                                                <span className="font-semibold">
                                                    {formatPrice(
                                                        report?.tip_summary.paid_total ?? 0
                                                    )}{' '}
                                                    تومان
                                                </span>
                                            </div>
                                        </div>
                                        {(report?.tip_summary.collected_items.length ?? 0) > 0 && (
                                            <div className="mt-3 border-t pt-3">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    انعام‌های دریافتی
                                                </p>
                                                <div className="space-y-1 text-sm">
                                                    {report?.tip_summary.collected_items.map(
                                                        (tip) => (
                                                            <div
                                                                key={`collected-${tip.tip_id}`}
                                                                className="flex justify-between gap-2"
                                                            >
                                                                <span>
                                                                    {tip.employee_name}
                                                                    {tip.invoice_number
                                                                        ? ` • ${tip.invoice_number}`
                                                                        : ''}
                                                                    {' • '}
                                                                    {paymentMethodLabels[
                                                                        tip.method
                                                                    ] ?? tip.method}
                                                                </span>
                                                                <span>
                                                                    {formatPrice(tip.amount)} تومان
                                                                </span>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        {(report?.tip_summary.payout_items.length ?? 0) > 0 && (
                                            <div className="mt-3 border-t pt-3">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    پرداخت‌های انعام
                                                </p>
                                                <div className="space-y-1 text-sm">
                                                    {report?.tip_summary.payout_items.map(
                                                        (payout) => (
                                                            <div
                                                                key={`payout-${payout.payout_id}`}
                                                                className="flex justify-between gap-2"
                                                            >
                                                                <span>
                                                                    {payout.employee_name}
                                                                    {' • '}
                                                                    {payout.is_previous_shift
                                                                        ? 'نسیه از انعام قبل'
                                                                        : 'انعام همین شیفت'}
                                                                </span>
                                                                <span>
                                                                    {formatPrice(payout.amount)}{' '}
                                                                    تومان
                                                                </span>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 font-semibold">نسیه، چک و وصول مطالبات</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">فروش نسیه</span>
                                                <span>{formatPrice(report?.credit_summary.total_credit_sales ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">فروش چکی</span>
                                                <span>{formatPrice(report?.check_summary.total_check_sales ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">چک‌های وصول‌شده</span>
                                                <span>{formatPrice(report?.check_summary.total_check_settled ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">وصول مطالبات (نسیه و چک)</span>
                                                <span>{formatPrice(report?.settlements?.total_amount ?? 0)} تومان</span>
                                            </div>
                                            <div className="flex justify-between border-t pt-2">
                                                <span className="text-muted-foreground">نسیه باقی‌مانده</span>
                                                <span>{formatPrice(report?.credit_summary.outstanding_credit ?? 0)} تومان</span>
                                            </div>
                                        </div>
                                        {report?.settlements && report.settlements.payments.length > 0 && (
                                            <div className="mt-3 border-t pt-3">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    جزئیات وصول مطالبات
                                                </p>
                                                <div className="space-y-1 text-sm">
                                                    {report.settlements.payments.map((payment) => (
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
                                                            <span>{formatPrice(payment.amount)} تومان</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {report && report.sales_by_product.length > 0 && (
                                    <div className="rounded-xl border bg-card p-4">
                                        <h3 className="mb-3 font-semibold">فروش به تفکیک محصول</h3>
                                        <div className="data-table-shell">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>محصول</TableHead>
                                                        <TableHead>تعداد</TableHead>
                                                        <TableHead>مبلغ فروش</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {report.sales_by_product.map((row, index) => (
                                                        <TableRow key={`${row.product_name}-${index}`}>
                                                            <TableCell>{row.product_name}</TableCell>
                                                            <TableCell>{formatQuantity(row.total_quantity)}</TableCell>
                                                            <TableCell>{formatPrice(row.total_sales)} تومان</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent value="invoices">
                                <div className="data-table-shell">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-[48px]" />
                                                <TableHead>شماره فاکتور</TableHead>
                                                <TableHead>مشتری</TableHead>
                                                <TableHead>وضعیت</TableHead>
                                                <TableHead>نوع فروش</TableHead>
                                                <TableHead>زمان ثبت</TableHead>
                                                <TableHead>جمع</TableHead>
                                                <TableHead>تخفیف</TableHead>
                                                <TableHead>مبلغ نهایی</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {detail.invoices.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={9}>
                                                        فاکتوری در این شیفت ثبت نشده است
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                detail.invoices.map((invoice) => (
                                                    <Fragment key={invoice.id}>
                                                        <TableRow>
                                                            <TableCell>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    aria-label="نمایش جزئیات فاکتور"
                                                                    onClick={() =>
                                                                        setExpandedInvoiceId(
                                                                            expandedInvoiceId === invoice.id
                                                                                ? null
                                                                                : invoice.id!
                                                                        )
                                                                    }
                                                                >
                                                                    {expandedInvoiceId === invoice.id ? (
                                                                        <ChevronUp className="h-4 w-4" />
                                                                    ) : (
                                                                        <ChevronDown className="h-4 w-4" />
                                                                    )}
                                                                </Button>
                                                            </TableCell>
                                                            <TableCell className="font-mono">
                                                                {invoice.invoice_number}
                                                            </TableCell>
                                                            <TableCell>{invoice.customer_name || '-'}</TableCell>
                                                            <TableCell>
                                                                <Badge
                                                                    variant={
                                                                        invoice.status === 'voided'
                                                                            ? 'destructive'
                                                                            : invoice.status === 'completed'
                                                                                ? 'default'
                                                                                : 'secondary'
                                                                    }
                                                                >
                                                                    {invoiceStatusLabels[invoice.status] ?? invoice.status}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                {saleTypeLabels[invoice.sale_type] ?? invoice.sale_type}
                                                            </TableCell>
                                                            <TableCell>
                                                                {invoice.created_at ? formatDateTime(invoice.created_at) : '-'}
                                                            </TableCell>
                                                            <TableCell>{formatPrice(invoice.subtotal)}</TableCell>
                                                            <TableCell>{formatPrice(invoice.discount)}</TableCell>
                                                            <TableCell className="font-bold">
                                                                {formatPrice(invoice.total)} تومان
                                                            </TableCell>
                                                        </TableRow>
                                                        {expandedInvoiceId === invoice.id && (
                                                            <TableRow>
                                                                <TableCell colSpan={9} className="bg-muted/40">
                                                                    <InvoiceExpandedDetails invoice={invoice} />
                                                                </TableCell>
                                                            </TableRow>
                                                        )}
                                                    </Fragment>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </TabsContent>

                            <TabsContent value="expenses" className="space-y-3">
                                <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3 text-sm">
                                    <span className="font-medium">مجموع هزینه‌های شیفت:</span>
                                    <span className="font-bold text-destructive">
                                        {formatPrice(report?.expense_summary.total ?? 0)} تومان
                                    </span>
                                </div>
                                <div className="data-table-shell">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>دسته‌بندی</TableHead>
                                                <TableHead>شرح</TableHead>
                                                <TableHead>مبلغ</TableHead>
                                                <TableHead>زمان ثبت</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {detail.expenses.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={4}>
                                                        هزینه‌ای در این شیفت ثبت نشده است
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                detail.expenses.map((expense) => (
                                                    <TableRow key={expense.id}>
                                                        <TableCell>
                                                            {expense.category
                                                                ? expenseCategoryLabels[expense.category] ?? expense.category
                                                                : 'سایر'}
                                                        </TableCell>
                                                        <TableCell>{expense.description}</TableCell>
                                                        <TableCell className="text-destructive">
                                                            {formatPrice(expense.amount)} تومان
                                                        </TableCell>
                                                        <TableCell>
                                                            {expense.created_at ? formatDateTime(expense.created_at) : '-'}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </TabsContent>

                            <TabsContent value="activity">
                                {detail.activity_logs.length === 0 ? (
                                    <div className="rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                                        <Activity className="mx-auto mb-3 h-8 w-8 opacity-50" />
                                        رویدادی برای این شیفت ثبت نشده است
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {detail.activity_logs.map((log) => (
                                            <div
                                                key={log.id}
                                                className="flex gap-3 rounded-xl border bg-card p-4"
                                            >
                                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                    <Activity className="h-4 w-4" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-sm font-semibold">
                                                            {activityActionLabels[log.action] ?? log.action}
                                                        </span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {log.created_at ? formatDateTime(log.created_at) : ''}
                                                        </span>
                                                    </div>
                                                    {log.details && (
                                                        <p className="mt-1 break-words text-sm text-muted-foreground">
                                                            {log.details}
                                                        </p>
                                                    )}
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        کاربر: {log.user_name || 'نامشخص'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </TabsContent>
                        </Tabs>
                    </div>
                ) : null}

                <DialogFooter className="sm:justify-start">
                    <Button variant="outline" onClick={onClose}>
                        بستن
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
