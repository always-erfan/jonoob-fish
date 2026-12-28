import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useShiftStore } from '@/stores/shiftStore'
import { reportService } from '@/services/report.service'
import { logger } from '@/utils/logger'
import type { Shift, ShiftReport } from 'src/shared/types'

interface CloseShiftFormProps {
    shift: Shift
    onClose: () => void
}

export function CloseShiftForm({ shift, onClose }: CloseShiftFormProps) {
    const { closeShift } = useShiftStore()
    const [closingCash, setClosingCash] = useState<number>(0)
    const [expectedCash, setExpectedCash] = useState<number>(0)
    const [cashReceived, setCashReceived] = useState<number>(0)
    const [cashExpenses, setCashExpenses] = useState<number>(0)
    const [report, setReport] = useState<ShiftReport | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        calculateExpectedCash()
    }, [shift])

    const calculateExpectedCash = async () => {
        try {
            const reportData = await reportService.generateShiftReport({
                shift_id: shift.id!
            })
            if (!reportData) return

            setReport(reportData)
            setCashReceived(reportData.cash_reconciliation.cash_received)
            setCashExpenses(reportData.cash_reconciliation.cash_expenses)
            setExpectedCash(reportData.cash_reconciliation.expected_cash)
        } catch (error) {
            logger.error('Failed to calculate expected cash', error)
        }
    }

    const handleSubmit = async () => {
        setIsSubmitting(true)
        const success = await closeShift(closingCash, expectedCash)
        setIsSubmitting(false)
        if (success) {
            onClose()
        }
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const difference = closingCash - expectedCash

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>بستن شیفت</DialogTitle>
                    <DialogDescription>
                        موجودی نقدی صندوق را شمارش و وارد کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Summary */}
                    <div className="space-y-2 p-4 bg-muted rounded-lg">
                        <div className="flex justify-between text-sm">
                            <span>موجودی اولیه:</span>
                            <span className="font-medium">{formatPrice(shift.opening_cash)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span>دریافتی نقدی:</span>
                            <span className="font-medium text-green-600">+{formatPrice(cashReceived)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span>هزینه‌های نقدی:</span>
                            <span className="font-medium text-destructive">-{formatPrice(cashExpenses)}</span>
                        </div>
                        {report && report.tip_summary.collected_total > 0 && (
                            <div className="flex justify-between text-sm">
                                <span>انعام دریافتی شیفت:</span>
                                <span className="font-medium text-amber-700">
                                    +{formatPrice(report.tip_summary.collected_total)}
                                </span>
                            </div>
                        )}
                        {report && report.tip_summary.paid_from_previous > 0 && (
                            <div className="flex justify-between text-sm">
                                <span>نسیه از انعام قبل:</span>
                                <span className="font-medium text-destructive">
                                    -{formatPrice(report.tip_summary.paid_from_previous)}
                                </span>
                            </div>
                        )}
                        <div className="border-t pt-2 flex justify-between font-bold">
                            <span>موجودی مورد انتظار:</span>
                            <span className="text-primary">{formatPrice(expectedCash)}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            موجودی مورد انتظار مطابق گزارش کامل پایان شیفت (شامل فروش ترازو،
                            کسورات، آورده‌ها و انعام) محاسبه می‌شود.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="closingCash">موجودی شمارش شده (تومان)</Label>
                        <Input
                            id="closingCash"
                            type="number"
                            value={closingCash}
                            onChange={(e) => setClosingCash(Number(e.target.value))}
                            min={0}
                            autoFocus
                        />
                    </div>

                    {difference !== 0 && (
                        <div
                            className={`p-3 rounded-lg text-sm ${difference < 0
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-green-500/10 text-green-600'
                                }`}
                        >
                            {difference < 0 ? 'کسری صندوق' : 'اضافی صندوق'}: {formatPrice(Math.abs(difference))} تومان
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        انصراف
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? 'در حال بستن...' : 'بستن شیفت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}