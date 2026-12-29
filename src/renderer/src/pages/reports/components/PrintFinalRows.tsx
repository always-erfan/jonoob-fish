import { formatPrintNumber, signedOption } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'
import { LedgerLine } from './LedgerLine'

export function PrintFinalRows({ model }: { model: PrintReportModel }) {
    const { sb, difference } = model
    return (
        <>
            <tr className="rd-r402">
                <td rowSpan={2} className="rd-c6strip" />
                <td colSpan={5} rowSpan={2} className="rd-final-cell rd-ledger-top">
                    <div className="rd-final-lines">
                        <LedgerLine
                            label="دریافتی از صندوقدار"
                            value={formatPrintNumber(sb.cash_from_cashier)}
                            bold
                        />
                        <LedgerLine
                            label="کسرو اضافات"
                            value={signedOption(difference)}
                            bold
                        />
                    </div>
                </td>
            </tr>
            <tr className="rd-r600" />
        </>
    )
}
