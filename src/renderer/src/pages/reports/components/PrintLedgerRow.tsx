import { LedgerLine } from './LedgerLine'

interface PrintLedgerRowProps {
    heightClass: string
    label: string
    value: string
    className?: string
    bold?: boolean
    colSpan?: number
}

export function PrintLedgerRow({
    heightClass,
    label,
    value,
    className = 'rd-ledger',
    bold,
    colSpan = 5
}: PrintLedgerRowProps) {
    return (
        <tr className={heightClass}>
            <td colSpan={colSpan} className={className}>
                <LedgerLine label={label} value={value} bold={bold} />
            </td>
        </tr>
    )
}
