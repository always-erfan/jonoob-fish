import { getDataRowClass } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'
import { PrintCreditCells } from './PrintCreditCells'
import { PrintSettlementCells } from './PrintSettlementCells'
import { PrintExpenseCells } from './PrintExpenseCells'

interface PrintDataRowsProps {
    creditRows: PrintReportModel['creditRows']
    settlementRows: PrintReportModel['settlementRows']
    expenseRows: PrintReportModel['expenseRows']
    cardTotals: PrintReportModel['cardTotals']
}

export function PrintDataRows({
    creditRows,
    settlementRows,
    expenseRows,
    cardTotals
}: PrintDataRowsProps) {
    return (
        <>
            {Array.from({ length: 13 }, (_, index) => (
                <tr key={`data-${index}`} className={getDataRowClass(index)}>
                    <PrintCreditCells row={creditRows[index]} />
                    <PrintSettlementCells row={settlementRows[index]} />
                    <PrintExpenseCells
                        index={index}
                        expense={expenseRows[index]}
                        cardTotals={cardTotals}
                    />
                </tr>
            ))}
        </>
    )
}
