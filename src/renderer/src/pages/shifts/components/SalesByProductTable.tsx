import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import type { ShiftReport } from 'src/shared/types'
import { formatPriceOrDash, formatQuantity } from '../helpers'

export function SalesByProductTable({ report }: { report: ShiftReport | null }) {
    if (!report || report.sales_by_product.length === 0) return null
    return (
        <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-semibold">فروش به تفکیک محصول</h3>
            <div className="data-table-shell">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>محصول</TableHead>
                            <TableHead>تعداد</TableHead>
                            <TableHead>مبلغ فروش</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {report.sales_by_product.map((row, index) => (
                            <TableRow key={`${row.product_name}-${index}`}>
                                <TableCell>{row.product_name}</TableCell>
                                <TableCell>{formatQuantity(row.total_quantity)}</TableCell>
                                <TableCell>{formatPriceOrDash(row.total_sales)} تومان</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
