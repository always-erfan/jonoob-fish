import { formatPrintNumber, shortDocumentNumber } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'

interface PrintCreditCellsProps {
    row?: PrintReportModel['creditRows'][number]
}

export function PrintCreditCells({ row }: PrintCreditCellsProps) {
    if (!row) {
        return (
            <>
                <td />
                <td />
                <td />
                <td />
            </>
        )
    }
    return (
        <>
            <td className="rd-doc-cell">{shortDocumentNumber(row.invoice_number)}</td>
            <td className="rd-name-cell">{row.customer_name}</td>
            <td>{row.sale_type === 'normal' ? '✓' : '—'}</td>
            <td className="rd-amount-cell rd-sep-left">{formatPrintNumber(row.credit_amount)}</td>
        </>
    )
}
