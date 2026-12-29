import { formatPrintNumber, formatQuantity, unitLabel } from '../utils/printReport'
import type { PrintReportModel } from '../utils/printReport'

interface PrintNonWeightedBoxProps {
    items: PrintReportModel['nonWeightedItems']
    total: number
}

export function PrintNonWeightedBox({ items, total }: PrintNonWeightedBoxProps) {
    return (
        <td colSpan={6} rowSpan={15} className="rd-nonweighted-box">
            <div className="rd-nonweighted-title">اجناس بدون وزن</div>
            <table className="rd-nw-table">
                <colgroup>
                    <col style={{ width: '52%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '32%' }} />
                </colgroup>
                <thead>
                    <tr>
                        <th className="rd-nw-name">نام کالا</th>
                        <th className="rd-nw-qty">تعداد</th>
                        <th className="rd-nw-amount">مبلغ</th>
                    </tr>
                </thead>
                <tbody>
                    {items.length === 0 ? (
                        <tr>
                            <td colSpan={3} className="rd-nw-empty">
                                موردی ثبت نشده
                            </td>
                        </tr>
                    ) : (
                        items.map((item) => (
                            <tr key={item.product_id}>
                                <td className="rd-nw-name">{item.product_name}</td>
                                <td className="rd-nw-qty">
                                    {formatQuantity(item.total_quantity)} {unitLabel(item.unit)}
                                </td>
                                <td className="rd-nw-amount">
                                    {formatPrintNumber(item.total_sales)}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
                <tfoot>
                    <tr>
                        <td colSpan={2} className="rd-nw-name">
                            جمع
                        </td>
                        <td className="rd-nw-amount">{formatPrintNumber(total)}</td>
                    </tr>
                </tfoot>
            </table>
        </td>
    )
}
