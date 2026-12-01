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
import { Badge } from '@/components/ui/badge'
import { reportService } from '@/services/report.service'
import { logger } from '@/utils/logger'
import { FileText, Printer, Calculator, TrendingDown, TrendingUp, DollarSign } from 'lucide-react'
import type { ShiftReport, Shift } from 'src/shared/types'

export default function ReportsPage() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [selectedShiftId, setSelectedShiftId] = useState<string>('')
    const [report, setReport] = useState<ShiftReport | null>(null)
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
            if (reportData?.cash_reconciliation.actual_cash) {
                setActualCash(reportData.cash_reconciliation.actual_cash.toString())
            }
        } catch (error) {
            logger.error('Failed to load shift report', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleRecalculate = async () => {
        if (!selectedShiftId || !actualCash) return

        setIsLoading(true)
        try {
            const reportData = await reportService.generateShiftReport({
                shift_id: Number(selectedShiftId),
                actual_cash: Number(actualCash)
            })
            setReport(reportData)
        } catch (error) {
            logger.error('Failed to recalculate report', error)
        } finally {
            setIsLoading(false)
        }
    }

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

            {/* Shift Selector */}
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

            {/* Report Content */}
            {isLoading ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <p className="text-muted-foreground">در حال بارگذاری گزارش...</p>
                    </CardContent>
                </Card>
            ) : report ? (
                <div className="space-y-6 print:space-y-4">
                    {/* Report Header */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <div className="text-center space-y-2">
                                <CardTitle className="text-2xl">ماهی جنوب</CardTitle>
                                <p className="text-sm text-muted-foreground">گزارش پایان شیفت</p>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="text-muted-foreground">صندوق‌دار:</span>
                                    <span className="font-medium mr-2">{report.user_name}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">نوع شیفت:</span>
                                    <span className="font-medium mr-2">
                                        {report.shift_type === 'morning' ? 'صبح' : 'عصر'}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">زمان شروع:</span>
                                    <span className="font-medium mr-2">{formatDateTime(report.start_time)}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">زمان پایان:</span>
                                    <span className="font-medium mr-2">
                                        {report.end_time ? formatDateTime(report.end_time) : '-'}
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Section 1: Scale Breakdown */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader className="bg-blue-50">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Calculator className="h-5 w-5" />
                                بخش اول: محاسبه از ترازو
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Total Scale Amount */}
                            <div className="p-4 bg-blue-100 rounded-lg">
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-lg">کل مبلغ ثبت شده در ترازو:</span>
                                    <span className="text-2xl font-bold text-blue-700">
                                        {formatPrice(report.scale_breakdown.total_scale_amount)} تومان
                                    </span>
                                </div>
                            </div>

                            {/* Deductions */}
                            <div className="space-y-2">
                                <h4 className="font-semibold text-destructive flex items-center gap-2">
                                    <TrendingDown className="h-4 w-4" />
                                    کسورات:
                                </h4>
                                <div className="space-y-1 pr-4">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">مبلغ کل کارتخوان‌ها:</span>
                                        <span className="font-medium text-destructive">
                                            -{formatPrice(report.scale_breakdown.deductions.card_payments)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">برگشتی‌ها:</span>
                                        <span className="font-medium text-destructive">
                                            -{formatPrice(report.scale_breakdown.deductions.voided_invoices)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">هزینه‌ها:</span>
                                        <span className="font-medium text-destructive">
                                            -{formatPrice(report.scale_breakdown.deductions.expenses)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">نسیه چاپ شده:</span>
                                        <span className="font-medium text-destructive">
                                            -{formatPrice(report.scale_breakdown.deductions.credit_sales)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">تخفیف‌ها و بن:</span>
                                        <span className="font-medium text-destructive">
                                            -{formatPrice(report.scale_breakdown.deductions.discounts)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t pt-2 mt-2">
                                        <span className="font-bold">جمع کسورات:</span>
                                        <span className="font-bold text-destructive">
                                            -{formatPrice(report.scale_breakdown.total_deductions)} تومان
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* After Deductions */}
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

                    {/* Section 2: Additions */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader className="bg-green-50">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <TrendingUp className="h-5 w-5" />
                                بخش دوم: آورده‌ها
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <h4 className="font-semibold text-green-700">اضافات:</h4>
                                <div className="space-y-1 pr-4">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">فروش متفرقه:</span>
                                        <span className="font-medium text-green-600">
                                            +{formatPrice(report.scale_breakdown.additions.miscellaneous_sales)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">وصول مطالبات:</span>
                                        <span className="font-medium text-green-600">
                                            +{formatPrice(report.scale_breakdown.additions.settlements)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">فروش بدون پرینت:</span>
                                        <span className="font-medium text-green-600">
                                            +{formatPrice(report.scale_breakdown.additions.non_printed_sales)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t pt-2 mt-2">
                                        <span className="font-bold">جمع اضافات:</span>
                                        <span className="font-bold text-green-600">
                                            +{formatPrice(report.scale_breakdown.total_additions)} تومان
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Settlements Detail */}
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

                            {/* Cash from Cashier */}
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

                    {/* Section 3: Cash Reconciliation */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader className="bg-purple-50">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <DollarSign className="h-5 w-5" />
                                بخش سوم: تطبیق صندوق
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Input for actual cash */}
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
                                    <Button onClick={handleRecalculate} disabled={isLoading || !actualCash}>
                                        محاسبه مجدد
                                    </Button>
                                </div>
                            </div>

                            {/* Cash Reconciliation Details */}
                            <div className="space-y-2 mt-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">موجودی اولیه شیفت:</span>
                                    <span className="font-medium">
                                        {formatPrice(report.cash_reconciliation.opening_cash)} تومان
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">دریافتی نقدی:</span>
                                    <span className="font-medium text-green-600">
                                        +{formatPrice(report.cash_reconciliation.cash_received)} تومان
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">هزینه‌های نقدی:</span>
                                    <span className="font-medium text-destructive">
                                        -{formatPrice(report.cash_reconciliation.cash_expenses)} تومان
                                    </span>
                                </div>
                                <div className="flex justify-between border-t pt-2">
                                    <span className="font-bold">موجودی مورد انتظار:</span>
                                    <span className="font-bold">
                                        {formatPrice(report.cash_reconciliation.expected_cash)} تومان
                                    </span>
                                </div>
                                {report.cash_reconciliation.actual_cash !== null && (
                                    <>
                                        <div className="flex justify-between">
                                            <span className="font-bold">موجودی شمارش شده:</span>
                                            <span className="font-bold">
                                                {formatPrice(report.cash_reconciliation.actual_cash)} تومان
                                            </span>
                                        </div>
                                        {report.cash_reconciliation.difference !== null && (
                                            <div className="flex justify-between border-t pt-2 mt-2 p-4 rounded-lg bg-gray-100">
                                                <span className="font-bold text-lg">کسر و اضافات:</span>
                                                <span
                                                    className={`font-bold text-2xl ${report.cash_reconciliation.difference < 0
                                                        ? 'text-destructive'
                                                        : report.cash_reconciliation.difference > 0
                                                            ? 'text-green-600'
                                                            : 'text-blue-600'
                                                        }`}
                                                >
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

                    {/* Additional Details */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <CardTitle className="text-lg">جزئیات تکمیلی</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Sales Summary */}
                            <div className="space-y-2">
                                <h4 className="font-semibold">خلاصه فروش:</h4>
                                <div className="space-y-1 pr-4 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">تعداد فاکتور:</span>
                                        <span>{report.sales_summary.total_invoices.toLocaleString('fa-IR')}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">تعداد ابطال:</span>
                                        <span>{report.sales_summary.total_voided.toLocaleString('fa-IR')}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">جمع کل:</span>
                                        <span>{formatPrice(report.sales_summary.subtotal)} تومان</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">تخفیف:</span>
                                        <span className="text-destructive">-{formatPrice(report.sales_summary.discount)} تومان</span>
                                    </div>
                                    <div className="flex justify-between border-t pt-1">
                                        <span className="font-bold">فروش خالص:</span>
                                        <span className="font-bold text-primary">{formatPrice(report.sales_summary.net_sales)} تومان</span>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Summary */}
                            <div className="space-y-2 mt-4">
                                <h4 className="font-semibold">خلاصه پرداخت‌ها:</h4>
                                <div className="space-y-1 pr-4 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">نقدی:</span>
                                        <span>
                                            {formatPrice(report.payment_summary.cash.total)} تومان
                                            <span className="text-xs text-muted-foreground mr-2">
                                                ({report.payment_summary.cash.count} پرداخت)
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">کارت بانکی:</span>
                                        <span>
                                            {formatPrice(report.payment_summary.card.total)} تومان
                                            <span className="text-xs text-muted-foreground mr-2">
                                                ({report.payment_summary.card.count} پرداخت)
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">نسیه:</span>
                                        <span>
                                            {formatPrice(report.payment_summary.credit.total)} تومان
                                            <span className="text-xs text-muted-foreground mr-2">
                                                ({report.payment_summary.credit.count} پرداخت)
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Bank Cards Breakdown */}
                            {report.bank_card_summary.length > 0 && (
                                <div className="space-y-2 mt-4">
                                    <h4 className="font-semibold">تفکیک کارت‌های بانکی:</h4>
                                    <div className="space-y-1 pr-4 text-sm">
                                        {report.bank_card_summary.map((card) => (
                                            <div key={card.bank_card_id} className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {card.bank_name} (****{card.card_number.slice(-4)})
                                                </span>
                                                <span className="font-medium">{formatPrice(card.total)} تومان</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Expenses */}
                            {report.expense_summary.count > 0 && (
                                <div className="space-y-2 mt-4">
                                    <h4 className="font-semibold">هزینه‌ها:</h4>
                                    <div className="space-y-1 pr-4 text-sm">
                                        {report.expense_summary.by_category.map((category) => (
                                            <div key={category.category} className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {category.category} ({category.count} مورد)
                                                </span>
                                                <span className="font-medium text-destructive">
                                                    -{formatPrice(category.total)} تومان
                                                </span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t pt-1">
                                            <span className="font-bold">مجموع هزینه‌ها:</span>
                                            <span className="font-bold text-destructive">
                                                -{formatPrice(report.expense_summary.total)} تومان
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <Card>
                    <CardContent className="py-12 text-center">
                        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">
                            یک شیفت را انتخاب کنید تا گزارش آن نمایش داده شود
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Print Styles */}
            <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:space-y-4,
          .print\\:space-y-4 * {
            visibility: visible;
          }
          .print\\:space-y-4 {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
        </div>
    )
}