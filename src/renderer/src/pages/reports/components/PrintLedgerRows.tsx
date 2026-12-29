import { formatPrintNumber } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'
import { LedgerLine } from './LedgerLine'
import { PrintLedgerRow } from './PrintLedgerRow'

interface LedgerRowDescriptor {
    heightClass: string
    label: string
    value: string
    className?: string
    bold?: boolean
}

function buildLedgerRows(model: PrintReportModel): LedgerRowDescriptor[] {
    const {
        sb,
        additions,
        deductions,
        displayExpenses,
        displayMiscSales,
        cardReaderTotal
    } = model
    return [
        {
            heightClass: 'rd-r454',
            className: 'rd-ledger rd-ledger-thick',
            label: 'پرینت ترازو',
            value: formatPrintNumber(sb.total_scale_amount)
        },
        {
            heightClass: 'rd-r454',
            label: 'کارت خوان',
            value: formatPrintNumber(cardReaderTotal)
        },
        {
            heightClass: 'rd-r454',
            label: 'برگشتی',
            value: formatPrintNumber(deductions.voided_invoices)
        },
        {
            heightClass: 'rd-r454',
            label: 'هزینه',
            value: formatPrintNumber(displayExpenses)
        },
        {
            heightClass: 'rd-r454',
            label: 'نسیه چاپ شده',
            value: formatPrintNumber(deductions.credit_sales)
        },
        {
            heightClass: 'rd-r454',
            label: 'تخفیف',
            value: formatPrintNumber(deductions.discounts)
        },
        {
            heightClass: 'rd-r646',
            className: 'rd-ledger rd-ledger-bottom',
            label: 'بن',
            value: formatPrintNumber(0)
        },
        {
            heightClass: 'rd-r454',
            className: 'rd-ledger rd-ledger-thick',
            label: 'جمع',
            value: formatPrintNumber(sb.total_deductions),
            bold: true
        },
        {
            heightClass: 'rd-r454',
            label: 'فروش متفرقه',
            value: formatPrintNumber(displayMiscSales)
        },
        {
            heightClass: 'rd-r454',
            label: 'وصول مطالبات',
            value: formatPrintNumber(additions.settlements)
        },
        {
            heightClass: 'rd-r454',
            label: 'فروش بدون پرینت',
            value: formatPrintNumber(additions.non_printed_sales)
        }
    ]
}

export function PrintLedgerRows({ model }: { model: PrintReportModel }) {
    const rows = buildLedgerRows(model)
    return (
        <>
            <tr className="rd-r454">
                <td colSpan={2} className="rd-ledger rd-ledger-thick rd-ledger-split">
                    <LedgerLine
                        label="چک"
                        value={formatPrintNumber(model.generalCheckTotal)}
                    />
                </td>
                <td colSpan={3} className="rd-ledger rd-ledger-thick">
                    <LedgerLine
                        label="اصغر تقی پور"
                        value={formatPrintNumber(model.checkSettledAsghar)}
                    />
                </td>
            </tr>
            {rows.map((row) => (
                <PrintLedgerRow key={row.label} {...row} />
            ))}
        </>
    )
}
