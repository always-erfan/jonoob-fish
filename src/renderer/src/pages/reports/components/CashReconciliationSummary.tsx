import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'

function getDifferenceTone(difference: number) {
    if (difference < 0) return 'text-destructive'
    if (difference > 0) return 'text-green-600'
    return 'text-blue-600'
}

export function CashReconciliationSummary({
    reconciliation
}: {
    reconciliation: ShiftReport['cash_reconciliation']
}) {
    const { difference } = reconciliation
    return (
        <div className="space-y-2 mt-4">
            <div className="flex justify-between">
                <span className="text-muted-foreground">موجودی اولیه شیفت:</span>
                <span className="font-medium">
                    {formatPrice(reconciliation.opening_cash)} تومان
                </span>
            </div>
            <div className="flex justify-between border-t pt-2">
                <span className="font-bold">موجودی مورد انتظار:</span>
                <span className="font-bold">
                    {formatPrice(reconciliation.expected_cash)} تومان
                </span>
            </div>
            {reconciliation.actual_cash !== null && (
                <>
                    <div className="flex justify-between">
                        <span className="font-bold">موجودی شمارش شده:</span>
                        <span className="font-bold">
                            {formatPrice(reconciliation.actual_cash)} تومان
                        </span>
                    </div>
                    {difference !== null && (
                        <div className="flex justify-between border-t pt-2 mt-2 p-4 rounded-lg bg-gray-100">
                            <span className="font-bold text-lg">کسر و اضافات:</span>
                            <span className={`font-bold text-2xl ${getDifferenceTone(difference)}`}>
                                {formatPrice(Math.abs(difference))} تومان
                                {difference < 0 && ' (کسری)'}
                                {difference > 0 && ' (اضافی)'}
                                {difference === 0 && ' (تراز)'}
                            </span>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
