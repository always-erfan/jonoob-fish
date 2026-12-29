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
    Download,
    Calculator,
    TrendingDown,
    TrendingUp,
    DollarSign,
    RotateCcw,
    HandCoins,
} from 'lucide-react'
import { toast } from 'sonner'
import type { ShiftReport, Shift, GenerateShiftReportInput } from 'src/shared/types'
import { PrintReport } from './PrintReport'
import { formatJalali } from '@/libs/jalali'


const parseNumericInput = (value: string): number | null => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
}

export default function ReportsPage() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [selectedShiftId, setSelectedShiftId] = useState<string>('')
    const [report, setReport] = useState<ShiftReport | null>(null)
    const [scaleAmount, setScaleAmount] = useState<string>('')
    const [actualCash, setActualCash] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [isExportingPdf, setIsExportingPdf] = useState(false)
    const [printerName, setPrinterName] = useState(() => {
        try {
            return localStorage.getItem('shift-report-printer-name') ?? ''
        } catch {
            return ''
        }
    })

    const handlePrinterNameChange = (value: string) => {
        setPrinterName(value)
        try {
            localStorage.setItem('shift-report-printer-name', value)
        } catch {
            // ignore storage errors
        }
    }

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

    const handleExportPdf = async () => {
        if (!report || isExportingPdf) return
        setIsExportingPdf(true)
        try {
            const date = formatJalali(report.start_time).replace(/\//g, '-')
            const filepath = await reportService.exportShiftReportPdf(
                `گزارش-روزانه-صندوق-${date}.pdf`
            )
            if (filepath) {
                toast.success('خروجی PDF با موفقیت ذخیره شد')
            }
        } finally {
            setIsExportingPdf(false)
        }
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
            check: 'چک',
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
                        <div className="flex flex-wrap items-center gap-2">
                            <label
                                htmlFor="printer-name"
                                className="whitespace-nowrap text-sm text-muted-foreground"
                            >
                                نام چاپ‌کننده:
                            </label>
                            <Input
                                id="printer-name"
                                value={printerName}
                                onChange={(e) => handlePrinterNameChange(e.target.value)}
                                placeholder="نام خود را وارد کنید"
                                className="w-44 bg-white"
                            />
                            <Button
                                variant="outline"
                                onClick={handleExportPdf}
                                disabled={isExportingPdf}
                            >
                                <Download className="ml-2 h-4 w-4" />
                                {isExportingPdf ? 'در حال خروجی...' : 'خروجی PDF'}
                            </Button>
                            <Button onClick={handlePrint}>
                                <Printer className="ml-2 h-4 w-4" />
                                چاپ گزارش
                            </Button>
                        </div>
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
                                        {report.scale_breakdown.deductions.check_payments > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground">چک‌های فروش و وصول‌شده:</span>
                                                <span className="font-medium text-destructive">-{formatPrice(report.scale_breakdown.deductions.check_payments)}</span>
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
                                        {report.scale_breakdown.deductions.tips_paid > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground">
                                                    پرداخت انعام همین شیفت:
                                                </span>
                                                <span className="font-medium text-destructive">
                                                    -{formatPrice(report.scale_breakdown.deductions.tips_paid)}
                                                </span>
                                            </div>
                                        )}
                                        {report.scale_breakdown.deductions.previous_tips_paid > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground">
                                                    نسیه از انعام قبل:
                                                </span>
                                                <span className="font-medium text-destructive">
                                                    -{formatPrice(
                                                        report.scale_breakdown.deductions
                                                            .previous_tips_paid
                                                    )}
                                                </span>
                                            </div>
                                        )}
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
                                        <span className="text-muted-foreground">وصول مطالبات (نسیه و چک):</span>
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
                                    {report.scale_breakdown.additions.tips_collected > 0 && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">
                                                انعام کارکنان دریافتی:
                                            </span>
                                            <span className="font-medium text-green-600">
                                                +{formatPrice(
                                                    report.scale_breakdown.additions.tips_collected
                                                )}
                                            </span>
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
                                                <div
                                                    key={`${payment.source ?? 'credit'}-${payment.payment_id}`}
                                                    className="flex justify-between text-sm"
                                                >
                                                    <span>
                                                        {payment.customer_name} (
                                                        {payment.source === 'check'
                                                            ? `چک ${payment.check_number ?? ''}${
                                                                  payment.due_date
                                                                      ? ` - سررسید ${formatJalali(payment.due_date)}`
                                                                      : ''
                                                              }`
                                                            : getPaymentMethodName(payment.method)}
                                                        )
                                                    </span>
                                                    <span className="font-medium">{formatPrice(payment.amount)} تومان</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {(report.tip_summary.collected_total > 0 ||
                                    report.tip_summary.paid_total > 0) && (
                                    <div className="mt-4 p-3 bg-amber-50 rounded-lg space-y-2">
                                        <h5 className="font-semibold flex items-center gap-2">
                                            <HandCoins className="h-4 w-4" />
                                            جزئیات انعام کارکنان
                                        </h5>
                                        {report.tip_summary.collected_items.map((tip) => (
                                            <div
                                                key={`collected-${tip.tip_id}`}
                                                className="flex justify-between gap-2 text-sm"
                                            >
                                                <span>
                                                    {tip.employee_name} - انعام دریافتی
                                                    {tip.invoice_number
                                                        ? ` (فاکتور ${tip.invoice_number})`
                                                        : ''}
                                                    {' - '}
                                                    {tip.method === 'card'
                                                        ? 'کارت بانکی'
                                                        : getPaymentMethodName(tip.method)}
                                                </span>
                                                <span className="font-medium text-green-700">
                                                    +{formatPrice(tip.amount)} تومان
                                                </span>
                                            </div>
                                        ))}
                                        {report.tip_summary.payout_items.map((payout) => (
                                            <div
                                                key={`payout-${payout.payout_id}`}
                                                className="flex justify-between gap-2 text-sm"
                                            >
                                                <span>
                                                    {payout.employee_name} -{' '}
                                                    {payout.is_previous_shift
                                                        ? 'نسیه از انعام قبل'
                                                        : 'پرداخت انعام همین شیفت'}
                                                </span>
                                                <span className="font-medium text-destructive">
                                                    -{formatPrice(payout.amount)} تومان
                                                </span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t pt-2 text-sm font-bold">
                                            <span>
                                                جمع انعام دریافتی / پرداختی:
                                            </span>
                                            <span>
                                                +{formatPrice(report.tip_summary.collected_total)}{' '}
                                                / -
                                                {formatPrice(report.tip_summary.paid_total)} تومان
                                            </span>
                                        </div>
                                        {report.tip_summary.paid_from_previous > 0 && (
                                            <div className="flex justify-between text-sm text-amber-800">
                                                <span>از آن بابت نسیه از انعام قبل:</span>
                                                <span className="font-semibold">
                                                    {formatPrice(
                                                        report.tip_summary.paid_from_previous
                                                    )}{' '}
                                                    تومان
                                                </span>
                                            </div>
                                        )}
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
            {report && !isLoading && (
                <PrintReport report={report} printerName={printerName} />
            )}

        </div>
    )
}