// src/renderer/src/pages/reports/ShiftReportPage.tsx
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { reportService } from '@/services/report.service'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import { FileText, Printer, Download } from 'lucide-react'
import type { ShiftReport, Shift } from 'src/shared/types'

export default function ReportsPage() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [selectedShiftId, setSelectedShiftId] = useState<string>('')
    const [report, setReport] = useState<ShiftReport | null>(null)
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
        } catch (error) {
            logger.error('Failed to load shift report', error)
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
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        انتخاب شیفت
                    </CardTitle>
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

                    {/* Sales Summary */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <CardTitle className="text-lg">خلاصه فروش</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">تعداد فاکتور:</span>
                                    <span className="font-medium">
                                        {report.sales_summary.total_invoices.toLocaleString('fa-IR')}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">تعداد ابطال:</span>
                                    <span className="font-medium">
                                        {report.sales_summary.total_voided.toLocaleString('fa-IR')}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">جمع کل:</span>
                                    <span className="font-medium">
                                        {formatPrice(report.sales_summary.subtotal)} تومان
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">تخفیف:</span>
                                    <span className="font-medium text-destructive">
                                        -{formatPrice(report.sales_summary.discount)} تومان
                                    </span>
                                </div>
                                <div className="flex justify-between border-t pt-2">
                                    <span className="font-bold">فروش خالص:</span>
                                    <span className="font-bold text-primary text-lg">
                                        {formatPrice(report.sales_summary.net_sales)} تومان
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Payment Summary */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <CardTitle className="text-lg">خلاصه پرداخت‌ها</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">نقدی:</span>
                                    <span className="font-medium">
                                        {formatPrice(report.payment_summary.cash.total)} تومان
                                        <span className="text-xs text-muted-foreground mr-2">
                                            ({report.payment_summary.cash.count} پرداخت)
                                        </span>
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">کارت بانکی:</span>
                                    <span className="font-medium">
                                        {formatPrice(report.payment_summary.card.total)} تومان
                                        <span className="text-xs text-muted-foreground mr-2">
                                            ({report.payment_summary.card.count} پرداخت)
                                        </span>
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">نسیه:</span>
                                    <span className="font-medium">
                                        {formatPrice(report.payment_summary.credit.total)} تومان
                                        <span className="text-xs text-muted-foreground mr-2">
                                            ({report.payment_summary.credit.count} پرداخت)
                                        </span>
                                    </span>
                                </div>
                                <div className="flex justify-between border-t pt-2">
                                    <span className="font-bold">مجموع دریافتی:</span>
                                    <span className="font-bold text-lg">
                                        {formatPrice(report.payment_summary.total_received)} تومان
                                    </span>
                                </div>
                            </div>

                            {/* Bank Cards Breakdown */}
                            {report.bank_card_summary.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    <p className="text-sm font-medium">تفکیک کارت‌های بانکی:</p>
                                    {report.bank_card_summary.map((card) => (
                                        <div key={card.bank_card_id} className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">
                                                {card.bank_name} (****{card.card_number.slice(-4)})
                                            </span>
                                            <span className="font-medium">{formatPrice(card.total)} تومان</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Expenses */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <CardTitle className="text-lg">هزینه‌ها</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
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
                                <div className="flex justify-between border-t pt-2">
                                    <span className="font-bold">مجموع هزینه‌ها:</span>
                                    <span className="font-bold text-destructive">
                                        -{formatPrice(report.expense_summary.total)} تومان
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Cash Reconciliation */}
                    <Card className="print:shadow-none print:border-2">
                        <CardHeader>
                            <CardTitle className="text-lg">تطبیق صندوق</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">موجودی اولیه:</span>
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
                                <div className="flex justify-between">
                                    <span className="font-bold">موجودی شمارش شده:</span>
                                    <span className="font-bold">
                                        {report.cash_reconciliation.actual_cash !== null
                                            ? `${formatPrice(report.cash_reconciliation.actual_cash)} تومان`
                                            : '-'}
                                    </span>
                                </div>
                                {report.cash_reconciliation.difference !== null && (
                                    <div className="flex justify-between border-t pt-2">
                                        <span className="font-bold">اختلاف:</span>
                                        <span
                                            className={`font-bold text-lg ${report.cash_reconciliation.difference < 0
                                                ? 'text-destructive'
                                                : report.cash_reconciliation.difference > 0
                                                    ? 'text-green-600'
                                                    : ''
                                                }`}
                                        >
                                            {formatPrice(Math.abs(report.cash_reconciliation.difference))} تومان
                                            {report.cash_reconciliation.difference < 0 && ' (کسری)'}
                                            {report.cash_reconciliation.difference > 0 && ' (اضافی)'}
                                            {report.cash_reconciliation.difference === 0 && ' (تراز)'}
                                        </span>
                                    </div>
                                )}
                            </div>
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