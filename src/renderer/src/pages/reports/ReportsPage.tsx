// src/renderer/src/pages/reports/ReportsPage.tsx
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { reportService } from '@/services/report.service'
import { logger } from '@/utils/logger'
import {
    FileText,
    Printer,
    Calculator,
    TrendingDown,
    TrendingUp,
    DollarSign,
    RotateCcw,
} from 'lucide-react'
import type { ShiftReport, Shift, GenerateShiftReportInput } from 'src/shared/types'

const fmt = (n: number) => new Intl.NumberFormat('fa-IR').format(Math.round(n))
const fmtQuantity = (n: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(n)

const parseNumericInput = (value: string): number | null => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
}

const cell = 'border border-black px-1 py-0.5'
const headCell = 'border border-black bg-gray-200 px-1 py-0.5 font-bold text-center'

function Dotted() {
    return <span className="inline-block w-full border-b border-dotted border-black">&nbsp;</span>
}

function PrintReport({ report }: { report: ShiftReport }) {
    const sb = report.scale_breakdown

    const salesRows = report.sales_by_product ?? []
    const incomeRows: Array<{ qty: string; name: string; amount: number }> = [
        ...(report.settlements?.payments ?? []).map((p) => ({
            qty: '۱',
            name: `وصول مطالبات - ${p.customer_name}`,
            amount: p.amount,
        })),
        ...(sb.additions.miscellaneous_sales > 0
            ? [{ qty: '۱', name: 'فروش متفرقه', amount: sb.additions.miscellaneous_sales }]
            : []),
        ...(sb.additions.non_printed_sales > 0
            ? [{ qty: '۱', name: 'فروش بدون پرینت', amount: sb.additions.non_printed_sales }]
            : []),
        ...(sb.additions.non_weighted_sales > 0
            ? [{ qty: '۱', name: 'فروش اقلام بدون وزن', amount: sb.additions.non_weighted_sales }]
            : []),
    ]
    const expenseRows = report.expense_summary.by_category

    const DATA_ROWS = 8
    const pad = <T,>(rows: T[], n: number): (T | null)[] => {
        const out: (T | null)[] = [...rows]
        while (out.length < n) out.push(null)
        return out.slice(0, n)
    }

    const salesPadded = pad(salesRows, DATA_ROWS)
    const incomePadded = pad(incomeRows, DATA_ROWS)
    const expensePadded = pad(expenseRows, DATA_ROWS)

    const cardLines: Array<[string, string]> = []
    for (const c of report.bank_card_summary) {
        cardLines.push([`بانک: ${c.bank_name}`, `****${c.card_number.slice(-4)}`])
        cardLines.push([`تراکنش: ${fmt(c.count)}`, fmt(c.total)])
    }
    const CARD_ROWS = 6
    const cardPadded = pad(cardLines, CARD_ROWS)

    const summaryRows: Array<{ label: string; value: number | null; bold?: boolean }> = [
        { label: 'کل فروش ثبت‌شده (ترازو)', value: sb.total_scale_amount },
        { label: 'کسر: کارتخوان', value: -sb.deductions.card_payments },
        ...(sb.deductions.transfer_payments > 0
            ? [{ label: 'کسر: انتقال وجه', value: -sb.deductions.transfer_payments }]
            : []),
        ...(sb.deductions.mixed_payments > 0
            ? [{ label: 'کسر: ترکیبی', value: -sb.deductions.mixed_payments }]
            : []),
        { label: 'کسر: برگشتی', value: -sb.deductions.voided_invoices },
        { label: 'کسر: هزینه‌ها', value: -sb.deductions.expenses },
        { label: 'کسر: نسیه چاپ‌شده', value: -sb.deductions.credit_sales },
        { label: 'تخفیف', value: -sb.deductions.discounts },
        { label: 'بن', value: null },
        { label: 'جمع کسورات', value: -sb.total_deductions, bold: true },
        { label: 'مانده پس از کسورات', value: sb.after_deductions, bold: true },
        { label: 'فروش متفرقه', value: sb.additions.miscellaneous_sales },
        { label: 'وصول مطالبات', value: sb.additions.settlements },
        { label: 'فروش بدون پرینت', value: sb.additions.non_printed_sales },
        ...(sb.additions.non_weighted_sales > 0
            ? [{ label: 'فروش اقلام بدون وزن', value: sb.additions.non_weighted_sales }]
            : []),
        { label: 'جمع اضافات', value: sb.total_additions, bold: true },
        { label: 'دریافتی از صندوقدار', value: sb.cash_from_cashier, bold: true },
        { label: 'موجودی اولیه', value: report.cash_reconciliation.opening_cash },
        { label: 'موجودی مورد انتظار', value: report.cash_reconciliation.expected_cash, bold: true },
        { label: 'موجودی شمارش‌شده', value: report.cash_reconciliation.actual_cash },
        { label: 'کسر و اضافات', value: report.cash_reconciliation.difference, bold: true },
        { label: 'چک', value: null },
        { label: 'وزن بدوی', value: null },
        { label: 'وزن خالص', value: null },
    ]

    const startDate = new Date(report.start_time)
    const startDateStr = startDate.toLocaleDateString('fa-IR')
    const startTimeStr = startDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    const endTimeStr = report.end_time
        ? new Date(report.end_time).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
        : '..........'

    const showSign = (v: number | null) => {
        if (v === null) return <Dotted />
        return v < 0 ? `-${fmt(Math.abs(v))}` : fmt(v)
    }

    return (
        <div className="hidden print:block" dir="rtl">
            <table className="w-full border-collapse border-2 border-black text-[11px]">
                <tbody>
                    {/* Header */}
                    <tr>
                        <td colSpan={9} className={cell}>
                            <div className="flex items-center justify-between px-2 py-1">
                                <span className="text-sm font-bold">ماهی و میگو تازه جنوب</span>
                                <span>
                                    تاریخ: {startDateStr} &nbsp;&nbsp; شماره: {report.shift_id} &nbsp;&nbsp; ساعت: {startTimeStr} تا {endTimeStr}
                                </span>
                            </div>
                        </td>
                    </tr>

                    {/* Section titles */}
                    <tr>
                        <th colSpan={4} className={headCell}>فروش‌ها</th>
                        <th colSpan={3} className={headCell}>آورده‌ها</th>
                        <th colSpan={2} className={headCell}>هزینه</th>
                    </tr>

                    {/* Column headers */}
                    <tr>
                        <th className={headCell}>بسته</th>
                        <th className={headCell}>نام</th>
                        <th className={headCell}>تعداد</th>
                        <th className={headCell}>مبلغ</th>
                        <th className={headCell}>تعداد</th>
                        <th className={headCell}>نام</th>
                        <th className={headCell}>مبلغ</th>
                        <th className={headCell}>شرح</th>
                        <th className={headCell}>مبلغ</th>
                    </tr>

                    {/* Data rows */}
                    {salesPadded.map((s, i) => {
                        const inc = incomePadded[i]
                        const exp = expensePadded[i]
                        return (
                            <tr key={i}>
                                <td className={cell}>{s ? '' : ''}</td>
                                <td className={cell}>{s?.product_name ?? ''}</td>
                                <td className={cell}>{s ? fmtQuantity(s.total_quantity) : ''}</td>
                                <td className={cell}>{s ? fmt(s.total_sales) : ''}</td>
                                <td className={cell}>{inc?.qty ?? ''}</td>
                                <td className={cell}>{inc?.name ?? ''}</td>
                                <td className={cell}>{inc ? fmt(inc.amount) : ''}</td>
                                <td className={cell}>{exp?.category ?? ''}</td>
                                <td className={cell}>{exp ? fmt(exp.total) : ''}</td>
                            </tr>
                        )
                    })}

                    {/* Card reader title */}
                    <tr>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <td className={cell}></td>
                        <th colSpan={2} className={headCell}>کارت خوان</th>
                    </tr>

                    {/* Card reader rows */}
                    {cardPadded.map((line, i) => (
                        <tr key={`card-${i}`}>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}></td>
                            <td className={cell}>{line?.[0] ?? ''}</td>
                            <td className={cell}>{line?.[1] ?? ''}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Bottom: notes (right) + summary (left) */}
            <table className="w-full border-collapse border-2 border-black text-[11px]">
                <tbody>
                    <tr>
                        {/* Notes box (right side in RTL) */}
                        <td className="border border-black align-top p-0" style={{ width: '45%' }}>
                            <div className="h-[240px] p-2 text-[10px] text-gray-500">توضیحات:</div>
                            <div className="border-t border-black h-[70px] p-2 text-[10px] text-gray-500">
                                امضا صندوق‌دار:
                            </div>
                        </td>

                        {/* Summary list (left side in RTL) */}
                        <td className="border border-black p-0" style={{ width: '55%' }}>
                            <table className="w-full border-collapse text-[11px]">
                                <tbody>
                                    {summaryRows.map((row, i) => (
                                        <tr key={i}>
                                            <td className={`border border-black px-2 py-[3px] ${row.bold ? 'font-bold' : ''}`} style={{ width: '55%' }}>
                                                {row.label}
                                            </td>
                                            <td className={`border border-black px-2 py-[3px] text-left ${row.bold ? 'font-bold' : ''}`} style={{ width: '45%' }}>
                                                {showSign(row.value)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    )
}

export default function ReportsPage() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [selectedShiftId, setSelectedShiftId] = useState<string>('')
    const [report, setReport] = useState<ShiftReport | null>(null)
    const [scaleAmount, setScaleAmount] = useState<string>('')
    const [actualCash, setActualCash] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        loadShifts()
    }, [])

    useEffect(() => {
        if (selectedShiftId) {
            loadReport(Number(selectedShiftId))
        }
    }, [selectedShiftId])

    const loadShifts = async () => {
        try {
            const result = await window.api.shifts.getAll()
            if (result.success && result.data) {
                setShifts(result.data)
            }
        } catch (error) {
            logger.error('Failed to load shifts', error)
        }
    }

    const loadReport = async (shiftId: number) => {
        setIsLoading(true)
        try {
            const reportData = await reportService.generateShiftReport({ shift_id: shiftId })
            setReport(reportData)
            if (reportData) {
                setScaleAmount(reportData.scale_breakdown.computed_scale_amount.toString())
                setActualCash(
                    reportData.cash_reconciliation.actual_cash !== null
                        ? reportData.cash_reconciliation.actual_cash.toString()
                        : ''
                )
            } else {
                setScaleAmount('')
                setActualCash('')
            }
        } catch (error) {
            logger.error('Failed to load shift report', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleRecalculate = async (overrides?: {
        total_scale_amount?: number
        actual_cash?: number
    }) => {
        if (!selectedShiftId) return

        const scaleTotal = overrides?.total_scale_amount ?? parseNumericInput(scaleAmount)
        const parsedActualCash = actualCash.trim() === '' ? null : parseNumericInput(actualCash)
        const actualCashValue = overrides?.actual_cash ?? parsedActualCash

        if (scaleTotal === null || scaleTotal < 0) return
        if (actualCash.trim() !== '' && actualCashValue === null) return

        const payload: GenerateShiftReportInput = {
            shift_id: Number(selectedShiftId),
            total_scale_amount: scaleTotal,
        }
        if (actualCashValue !== null) {
            payload.actual_cash = actualCashValue
        }

        setIsLoading(true)
        try {
            const reportData = await reportService.generateShiftReport(payload)
            if (reportData) {
                setReport(reportData)
            }
        } catch (error) {
            logger.error('Failed to recalculate report', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleResetScaleAmount = async () => {
        if (!report) return
        const computed = report.scale_breakdown.computed_scale_amount
        setScaleAmount(computed.toString())
        await handleRecalculate({ total_scale_amount: computed })
    }

    const parsedScaleAmount = parseNumericInput(scaleAmount)
    const canRecalculate =
        Boolean(selectedShiftId) &&
        !isLoading &&
        parsedScaleAmount !== null &&
        parsedScaleAmount >= 0 &&
        (actualCash.trim() === '' || parseNumericInput(actualCash) !== null)

    const handlePrint = () => {
        window.print()
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const formatDateTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('fa-IR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    const getPaymentMethodName = (method: string) => {
        const map: Record<string, string> = {
            cash: 'نقدی',
            card: 'کارت بانکی',
            credit: 'نسیه',
            transfer: 'انتقال وجه',
            mixed: 'ترکیبی',
        }
        return map[method] || method
    }

    return (
        <div className="space-y-6">
            {/* ===== Screen-only view ===== */}
            <div className="print:hidden space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">گزارش پایان شیفت</h1>
                        <p className="text-muted-foreground">مشاهده و چاپ گزارش‌های شیفت</p>
                    </div>
                    {report && (
                        <Button onClick={handlePrint}>
                            <Printer className="ml-2 h-4 w-4" />
                            چاپ گزارش
                        </Button>
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            <CardTitle className="text-lg">انتخاب شیفت</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Select value={selectedShiftId} onValueChange={setSelectedShiftId}>
                            <SelectTrigger>
                                <SelectValue placeholder="انتخاب شیفت" />
                            </SelectTrigger>
                            <SelectContent>
                                {shifts.map((shift) => (
                                    <SelectItem key={shift.id} value={shift.id!.toString()}>
                                        شیفت {shift.type === 'morning' ? 'صبح' : 'عصر'} - {formatDateTime(shift.start_time)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </CardContent>
                </Card>

                {isLoading ? (
                    <Card>
                        <CardContent className="py-12 text-center">
                            <p className="text-muted-foreground">در حال بارگذاری گزارش...</p>
                        </CardContent>
                    </Card>
                ) : report ? (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="bg-blue-50">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Calculator className="h-5 w-5" />
                                    بخش اول: محاسبه از ترازو
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="p-4 bg-blue-100 rounded-lg space-y-3">
                                    <label
                                        htmlFor="total-scale-amount"
                                        className="font-bold text-lg block"
                                    >
                                        کل مبلغ چاپ‌شده ترازو (تومان):
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        <Input
                                            id="total-scale-amount"
                                            type="number"
                                            min={0}
                                            value={scaleAmount}
                                            onChange={(e) => setScaleAmount(e.target.value)}
                                            className="flex-1 bg-white text-lg font-bold"
                                        />
                                        <Button
                                            onClick={() => handleRecalculate()}
                                            disabled={!canRecalculate}
                                        >
                                            اعمال
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={handleResetScaleAmount}
                                            disabled={
                                                !canRecalculate ||
                                                (parsedScaleAmount !== null &&
                                                    parsedScaleAmount ===
                                                        report.scale_breakdown.computed_scale_amount)
                                            }
                                        >
                                            <RotateCcw className="ml-2 h-4 w-4" />
                                            مقدار خودکار
                                        </Button>
                                    </div>
                                    <p className="text-sm text-blue-900">
                                        مبلغ محاسبه‌شده خودکار از فروش اقلام وزن‌دار (کیلوگرم/گرم):{' '}
                                        {formatPrice(report.scale_breakdown.computed_scale_amount)} تومان
                                        {report.scale_breakdown.is_scale_amount_overridden &&
                                            ' • ویرایش‌شده توسط کاربر'}
                                    </p>
                                    <p className="text-xs text-blue-800">
                                        این مبلغ فقط شامل اقلام وزن‌دار است؛ در صورت نیاز می‌توانید آن را
                                        با مبلغ چاپ‌شده ترازو هماهنگ کنید.
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-semibold text-destructive flex items-center gap-2">
                                        <TrendingDown className="h-4 w-4" />
                                        کسورات:
                                    </h4>
                                    <div className="space-y-1 pr-4">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">مبلغ کل کارتخوان‌ها:</span>
                                            <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.card_payments)}</span>
                                        </div>
                                        {report.scale_breakdown.deductions.transfer_payments > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground">انتقال وجه:</span>
                                                <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.transfer_payments)}</span>
                                            </div>
                                        )}
                                        {report.scale_breakdown.deductions.mixed_payments > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground">پرداخت ترکیبی:</span>
                                                <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.mixed_payments)}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">برگشتی‌ها:</span>
                                            <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.voided_invoices)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">هزینه‌ها:</span>
                                            <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.expenses)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">نسیه چاپ شده:</span>
                                            <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.credit_sales)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">تخفیف‌ها و بن:</span>
                                            <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.discounts)}</span>
                                        </div>
                                        <div className="flex justify-between border-t pt-2 mt-2">
                                            <span className="font-bold">جمع کسورات:</span>
                                            <span className="font-bold text-destructive">-{formatPrice(report.scale_breakdown.total_deductions)} تومان</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-3 bg-yellow-100 rounded-lg">
                                    <div className="flex justify-between items-center">
                                        <span className="font-bold">جمع بعد از کسورات:</span>
                                        <span className={`text-xl font-bold ${report.scale_breakdown.after_deductions >= 0 ? 'text-green-700' : 'text-destructive'}`}>
                                            {formatPrice(report.scale_breakdown.after_deductions)} تومان
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="bg-green-50">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5" />
                                    بخش دوم: آورده‌ها
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1 pr-4">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">فروش متفرقه:</span>
                                        <span className="font-medium text-green-600">+{formatPrice(report.scale_breakdown.additions.miscellaneous_sales)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">وصول مطالبات:</span>
                                        <span className="font-medium text-green-600">+{formatPrice(report.scale_breakdown.additions.settlements)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">فروش بدون پرینت:</span>
                                        <span className="font-medium text-green-600">+{formatPrice(report.scale_breakdown.additions.non_printed_sales)}</span>
                                    </div>
                                    {report.scale_breakdown.additions.non_weighted_sales > 0 && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">فروش اقلام بدون وزن:</span>
                                            <span className="font-medium text-green-600">+{formatPrice(report.scale_breakdown.additions.non_weighted_sales)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t pt-2 mt-2">
                                        <span className="font-bold">جمع اضافات:</span>
                                        <span className="font-bold text-green-600">+{formatPrice(report.scale_breakdown.total_additions)} تومان</span>
                                    </div>
                                </div>
                                {report.settlements && report.settlements.count > 0 && (
                                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                        <h5 className="font-semibold mb-2">جزئیات وصول مطالبات:</h5>
                                        <div className="space-y-1">
                                            {report.settlements.payments.map((payment) => (
                                                <div key={payment.payment_id} className="flex justify-between text-sm">
                                                    <span>{payment.customer_name} ({getPaymentMethodName(payment.method)})</span>
                                                    <span className="font-medium">{formatPrice(payment.amount)} تومان</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="p-4 bg-green-100 rounded-lg mt-4">
                                    <div className="flex justify-between items-center">
                                        <span className="font-bold text-lg">دریافتی از صندوقدار:</span>
                                        <span className="text-2xl font-bold text-green-700">
                                            {formatPrice(report.scale_breakdown.cash_from_cashier)} تومان
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="bg-purple-50">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <DollarSign className="h-5 w-5" />
                                    بخش سوم: تطبیق صندوق
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">موجودی نقدی شمارش شده (تومان):</label>
                                    <div className="flex gap-2">
                                        <Input
                                            type="number"
                                            value={actualCash}
                                            onChange={(e) => setActualCash(e.target.value)}
                                            placeholder="مبلغ را وارد کنید"
                                            className="flex-1"
                                        />
                                        <Button
                                            onClick={() => handleRecalculate()}
                                            disabled={!canRecalculate}
                                        >
                                            محاسبه مجدد
                                        </Button>
                                    </div>
                                </div>
                                <div className="space-y-2 mt-4">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">موجودی اولیه شیفت:</span>
                                        <span className="font-medium">{formatPrice(report.cash_reconciliation.opening_cash)} تومان</span>
                                    </div>
                                    <div className="flex justify-between border-t pt-2">
                                        <span className="font-bold">موجودی مورد انتظار:</span>
                                        <span className="font-bold">{formatPrice(report.cash_reconciliation.expected_cash)} تومان</span>
                                    </div>
                                    {report.cash_reconciliation.actual_cash !== null && (
                                        <>
                                            <div className="flex justify-between">
                                                <span className="font-bold">موجودی شمارش شده:</span>
                                                <span className="font-bold">{formatPrice(report.cash_reconciliation.actual_cash)} تومان</span>
                                            </div>
                                            {report.cash_reconciliation.difference !== null && (
                                                <div className="flex justify-between border-t pt-2 mt-2 p-4 rounded-lg bg-gray-100">
                                                    <span className="font-bold text-lg">کسر و اضافات:</span>
                                                    <span className={`font-bold text-2xl ${report.cash_reconciliation.difference < 0 ? 'text-destructive' : report.cash_reconciliation.difference > 0 ? 'text-green-600' : 'text-blue-600'}`}>
                                                        {formatPrice(Math.abs(report.cash_reconciliation.difference))} تومان
                                                        {report.cash_reconciliation.difference < 0 && ' (کسری)'}
                                                        {report.cash_reconciliation.difference > 0 && ' (اضافی)'}
                                                        {report.cash_reconciliation.difference === 0 && ' (تراز)'}
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                ) : (
                    <Card>
                        <CardContent className="py-12 text-center">
                            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                            <p className="text-muted-foreground">یک شیفت را انتخاب کنید تا گزارش آن نمایش داده شود</p>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* ===== Print-only form ===== */}
            {report && !isLoading && <PrintReport report={report} />}

            <style>{`
                @media print {
                    @page { size: A4 portrait; margin: 6mm; }
                    body { background: white !important; }
                }
            `}</style>
        </div>
    )
}