import { HandCoins } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'
import { getPaymentMethodName } from '../utils/reportFormat'
import { TipsSummaryFooter } from './TipsSummaryFooter'

export function TipsDetail({ tipSummary }: { tipSummary: ShiftReport['tip_summary'] }) {
    return (
        <div className="mt-4 p-3 bg-amber-50 rounded-lg space-y-2">
            <h5 className="font-semibold flex items-center gap-2">
                <HandCoins className="h-4 w-4" />
                جزئیات انعام کارکنان
            </h5>
            {tipSummary.collected_items.map((tip) => (
                <div
                    key={`collected-${tip.tip_id}`}
                    className="flex justify-between gap-2 text-sm"
                >
                    <span>
                        {tip.employee_name} - انعام دریافتی
                        {tip.invoice_number ? ` (فاکتور ${tip.invoice_number})` : ''}
                        {' - '}
                        {tip.method === 'card' ? 'کارت بانکی' : getPaymentMethodName(tip.method)}
                    </span>
                    <span className="font-medium text-green-700">
                        +{formatPrice(tip.amount)} تومان
                    </span>
                </div>
            ))}
            {tipSummary.payout_items.map((payout) => (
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
            <TipsSummaryFooter tipSummary={tipSummary} />
        </div>
    )
}
