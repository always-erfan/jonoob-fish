import type { Shift, ShiftReport } from 'src/shared/types'
import { CashReconciliationCard, PaymentSummaryCard, SalesSummaryCard } from './SummaryCards'
import { CreditSummaryCard } from './CreditSummaryCard'
import { SalesByProductTable } from './SalesByProductTable'
import { TipSummaryCard } from './TipSummaryCard'

interface ShiftSummaryTabProps {
    shift: Shift
    report: ShiftReport | null
}

export function ShiftSummaryTab({ shift, report }: ShiftSummaryTabProps) {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
                <SalesSummaryCard report={report} />
                <PaymentSummaryCard report={report} />
                <CashReconciliationCard shift={shift} report={report} />
                <TipSummaryCard report={report} />
                <CreditSummaryCard report={report} />
            </div>
            <SalesByProductTable report={report} />
        </div>
    )
}
