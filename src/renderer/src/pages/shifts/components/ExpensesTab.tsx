import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/libs/format'
import type { Expense, ShiftReport } from 'src/shared/types'
import { expenseCategoryLabels, formatPriceOrDash } from '../helpers'

interface ExpensesTabProps {
    expenses: Expense[]
    report: ShiftReport | null
}

export function ExpensesTab({ expenses, report }: ExpensesTabProps) {
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3 text-sm">
                <span className="font-medium">مجموع هزینه‌های شیفت:</span>
                <span className="font-bold text-destructive">
                    {formatPriceOrDash(report?.expense_summary.total ?? 0)} تومان
                </span>
            </div>
            <div className="data-table-shell">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>دسته‌بندی</TableHead>
                            <TableHead>شرح</TableHead>
                            <TableHead>مبلغ</TableHead>
                            <TableHead>زمان ثبت</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {expenses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4}>هزینه‌ای در این شیفت ثبت نشده است</TableCell>
                            </TableRow>
                        ) : (
                            expenses.map((expense) => (
                                <TableRow key={expense.id}>
                                    <TableCell>
                                        {expense.category
                                            ? expenseCategoryLabels[expense.category] ?? expense.category
                                            : 'سایر'}
                                    </TableCell>
                                    <TableCell>{expense.description}</TableCell>
                                    <TableCell className="text-destructive">
                                        {formatPriceOrDash(expense.amount)} تومان
                                    </TableCell>
                                    <TableCell>
                                        {expense.created_at ? formatDateTime(expense.created_at) : '-'}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
