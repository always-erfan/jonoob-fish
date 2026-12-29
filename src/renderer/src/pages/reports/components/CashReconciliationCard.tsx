import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DollarSign } from 'lucide-react'
import type { ShiftReport } from 'src/shared/types'
import { CashInputSection } from './CashInputSection'
import { CashReconciliationSummary } from './CashReconciliationSummary'

interface CashReconciliationCardProps {
    report: ShiftReport
    actualCash: string
    canRecalculate: boolean
    onActualCashChange: (value: string) => void
    onRecalculate: () => void | Promise<void>
}

export function CashReconciliationCard({
    report,
    actualCash,
    canRecalculate,
    onActualCashChange,
    onRecalculate
}: CashReconciliationCardProps) {
    return (
        <Card>
            <CardHeader className="bg-purple-50">
                <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    بخش سوم: تطبیق صندوق
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <CashInputSection
                    actualCash={actualCash}
                    canRecalculate={canRecalculate}
                    onActualCashChange={onActualCashChange}
                    onRecalculate={onRecalculate}
                />
                <CashReconciliationSummary reconciliation={report.cash_reconciliation} />
            </CardContent>
        </Card>
    )
}
