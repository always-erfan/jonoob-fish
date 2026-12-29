import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RotateCcw } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'

interface ScaleInputPanelProps {
    report: ShiftReport
    scaleAmount: string
    parsedScaleAmount: number | null
    canRecalculate: boolean
    onScaleAmountChange: (value: string) => void
    onRecalculate: () => void | Promise<void>
    onResetScaleAmount: () => void | Promise<void>
}

export function ScaleInputPanel({
    report,
    scaleAmount,
    parsedScaleAmount,
    canRecalculate,
    onScaleAmountChange,
    onRecalculate,
    onResetScaleAmount
}: ScaleInputPanelProps) {
    const sb = report.scale_breakdown
    const isAutoAmount = parsedScaleAmount !== null && parsedScaleAmount === sb.computed_scale_amount
    return (
        <div className="p-4 bg-blue-100 rounded-lg space-y-3">
            <label htmlFor="total-scale-amount" className="font-bold text-lg block">
                کل مبلغ چاپ‌شده ترازو (تومان):
            </label>
            <div className="flex flex-wrap gap-2">
                <Input
                    id="total-scale-amount"
                    type="number"
                    min={0}
                    value={scaleAmount}
                    onChange={(e) => onScaleAmountChange(e.target.value)}
                    className="flex-1 bg-white text-lg font-bold"
                />
                <Button onClick={() => void onRecalculate()} disabled={!canRecalculate}>
                    اعمال
                </Button>
                <Button
                    variant="outline"
                    onClick={() => void onResetScaleAmount()}
                    disabled={!canRecalculate || isAutoAmount}
                >
                    <RotateCcw className="ml-2 h-4 w-4" />
                    مقدار خودکار
                </Button>
            </div>
            <p className="text-sm text-blue-900">
                مبلغ محاسبه‌شده خودکار از فروش اقلام وزن‌دار (کیلوگرم/گرم):{' '}
                {formatPrice(sb.computed_scale_amount)} تومان
                {sb.is_scale_amount_overridden && ' • ویرایش‌شده توسط کاربر'}
            </p>
            <p className="text-xs text-blue-800">
                این مبلغ فقط شامل اقلام وزن‌دار است؛ در صورت نیاز می‌توانید آن را با مبلغ چاپ‌شده
                ترازو هماهنگ کنید.
            </p>
        </div>
    )
}
