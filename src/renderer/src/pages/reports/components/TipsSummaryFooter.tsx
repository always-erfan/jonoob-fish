import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'

export function TipsSummaryFooter({ tipSummary }: { tipSummary: ShiftReport['tip_summary'] }) {
    return (
        <>
            <div className="flex justify-between border-t pt-2 text-sm font-bold">
                <span>جمع انعام دریافتی / پرداختی:</span>
                <span>
                    +{formatPrice(tipSummary.collected_total)} / -
                    {formatPrice(tipSummary.paid_total)} تومان
                </span>
            </div>
            {tipSummary.paid_from_previous > 0 && (
                <div className="flex justify-between text-sm text-amber-800">
                    <span>از آن بابت نسیه از انعام قبل:</span>
                    <span className="font-semibold">
                        {formatPrice(tipSummary.paid_from_previous)} تومان
                    </span>
                </div>
            )}
        </>
    )
}
