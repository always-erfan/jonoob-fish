import { formatPrintNumber } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'
import { LedgerLine } from './LedgerLine'
import { PrintColgroup } from './PrintColgroup'
import { PrintDataRows } from './PrintDataRows'
import { PrintFinalRows } from './PrintFinalRows'
import { PrintLedgerRows } from './PrintLedgerRows'
import { PrintNonWeightedBox } from './PrintNonWeightedBox'
import { PrintTableHeader } from './PrintTableHeader'

export function PrintReportTable({ model }: { model: PrintReportModel }) {
    const {
        creditRows,
        settlementRows,
        expenseRows,
        cardTotals,
        nonWeightedItems,
        nonWeightedTotal,
        cashReceived
    } = model
    return (
        <table className="rd-table">
            <PrintColgroup />
            <tbody>
                <PrintTableHeader />
                <PrintDataRows
                    creditRows={creditRows}
                    settlementRows={settlementRows}
                    expenseRows={expenseRows}
                    cardTotals={cardTotals}
                />
                <tr className="rd-r454">
                    <PrintNonWeightedBox items={nonWeightedItems} total={nonWeightedTotal} />
                    <td rowSpan={13} className="rd-c6strip rd-c6strip-top" />
                    <td colSpan={5} className="rd-ledger rd-ledger-thick">
                        <LedgerLine label="وجه نقد" value={formatPrintNumber(cashReceived)} />
                    </td>
                </tr>
                <PrintLedgerRows model={model} />
                <PrintFinalRows model={model} />
            </tbody>
        </table>
    )
}
