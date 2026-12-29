import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { formatPrice } from '@/libs/format'
import { AdditionsSummary } from './AdditionsSummary'
import { SettlementsDetail } from './SettlementsDetail'
import { TipsDetail } from './TipsDetail'

export function AdditionsCard({ report }: { report: ShiftReport }) {
    const { settlements, tip_summary } = report
    return (
        <Card>
            <CardHeader className="bg-green-50">
                <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    بخش دوم: آورده‌ها
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <AdditionsSummary report={report} />
                {settlements && settlements.count > 0 && (
                    <SettlementsDetail settlements={settlements} />
                )}
                {(tip_summary.collected_total > 0 || tip_summary.paid_total > 0) && (
                    <TipsDetail tipSummary={tip_summary} />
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
    )
}
