import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface CashInputSectionProps {
    actualCash: string
    canRecalculate: boolean
    onActualCashChange: (value: string) => void
    onRecalculate: () => void | Promise<void>
}

export function CashInputSection({
    actualCash,
    canRecalculate,
    onActualCashChange,
    onRecalculate
}: CashInputSectionProps) {
    return (
        <div className="space-y-2">
            <label className="text-sm font-medium">موجودی نقدی شمارش شده (تومان):</label>
            <div className="flex gap-2">
                <Input
                    type="number"
                    value={actualCash}
                    onChange={(e) => onActualCashChange(e.target.value)}
                    placeholder="مبلغ را وارد کنید"
                    className="flex-1"
                />
                <Button onClick={() => void onRecalculate()} disabled={!canRecalculate}>
                    محاسبه مجدد
                </Button>
            </div>
        </div>
    )
}
