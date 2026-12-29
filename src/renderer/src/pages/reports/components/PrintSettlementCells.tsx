import { formatPrintNumber, persianDigits } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'

interface PrintSettlementCellsProps {
    row?: PrintReportModel['settlementRows'][number]
}

export function PrintSettlementCells({ row }: PrintSettlementCellsProps) {
    if (!row) {
        return (
            <>
                <td />
                <td colSpan={3} />
                <td />
            </>
        )
    }
    const documentNumber =
        row.source === 'check' || row.method === 'check'
            ? persianDigits(row.check_number ?? String(row.payment_id))
            : persianDigits(row.payment_id)
    return (
        <>
            <td className="rd-doc-cell">{documentNumber}</td>
            <td colSpan={3} className="rd-name-cell">
                {row.customer_name}
            </td>
            <td className="rd-amount-cell rd-sep-left">{formatPrintNumber(row.amount)}</td>
        </>
    )
}
