import {
    CARD_ROW_LABELS,
    formatPrintNumber,
    getCardLabelClass
} from '../utils/printReport'
import type { CardRowLabel, PrintReportModel } from '../utils/printReport'

interface PrintExpenseCellsProps {
    index: number
    expense?: PrintReportModel['expenseRows'][number]
    cardTotals: Record<CardRowLabel, number>
}

export function PrintExpenseCells({ index, expense, cardTotals }: PrintExpenseCellsProps) {
    if (index <= 5) {
        return (
            <>
                <td colSpan={2} className="rd-name-cell">
                    {expense ? expense.description : ''}
                </td>
                <td className="rd-amount-cell">
                    {expense ? formatPrintNumber(expense.amount) : ''}
                </td>
            </>
        )
    }

    if (index === 6) {
        return (
            <td colSpan={3} className="rd-card-reader-title">
                کارت خوان
            </td>
        )
    }

    const label = CARD_ROW_LABELS[index - 7]
    const value = label ? cardTotals[label] : 0
    return (
        <>
            <td className={getCardLabelClass(label)}>{label}</td>
            <td colSpan={2} className="rd-amount-cell">
                {formatPrintNumber(value)}
            </td>
        </>
    )
}
