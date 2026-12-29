import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Calculator } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'
import { ScaleInputPanel } from './ScaleInputPanel'
import { DeductionsBreakdown } from './DeductionsBreakdown'

interface ScaleCalculationCardProps {
    report: ShiftReport
    scaleAmount: string
    parsedScaleAmount: number | null
    canRecalculate: boolean
    onScaleAmountChange: (value: string) => void
    onRecalculate: () => void | Promise<void>
    onResetScaleAmount: () => void | Promise<void>
}

export function ScaleCalculationCard({
    report,
    scaleAmount,
    parsedScaleAmount,
    canRecalculate,
    onScaleAmountChange,
    onRecalculate,
    onResetScaleAmount
}: ScaleCalculationCardProps) {
    const sb = report.scale_breakdown
    return (
        <Card>
            <CardHeader className="bg-blue-50">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Calculator className="h-5 w-5" />
                    بخش اول: محاسبه از ترازو
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <ScaleInputPanel
                    report={report}
                    scaleAmount={scaleAmount}
                    parsedScaleAmount={parsedScaleAmount}
                    canRecalculate={canRecalculate}
                    onScaleAmountChange={onScaleAmountChange}
                    onRecalculate={onRecalculate}
                    onResetScaleAmount={onResetScaleAmount}
                />
                <DeductionsBreakdown report={report} />
                <div className="p-3 bg-yellow-100 rounded-lg">
                    <div className="flex justify-between items-center">
                        <span className="font-bold">جمع بعد از کسورات:</span>
                        <span
                            className={`text-xl font-bold ${
                                sb.after_deductions >= 0 ? 'text-green-700' : 'text-destructive'
                            }`}
                        >
                            {formatPrice(sb.after_deductions)} تومان
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
