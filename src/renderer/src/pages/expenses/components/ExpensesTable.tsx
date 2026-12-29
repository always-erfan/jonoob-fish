import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice } from '@/libs/format'
import { Trash2 } from 'lucide-react'
import type { Expense } from 'src/shared/types'

interface ExpensesTableProps {
    expenses: Expense[]
    isLoading: boolean
    onDelete: (expense: Expense) => void
}

export function ExpensesTable({ expenses, isLoading, onDelete }: ExpensesTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>دسته‌بندی</TableHead><TableHead>شرح</TableHead><TableHead>مبلغ</TableHead><TableHead>زمان ثبت</TableHead><TableHead className="w-[80px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={5} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : expenses.length === 0 ? (
                        <TableRow><TableCell colSpan={5} className="py-8 text-center">هزینه‌ای ثبت نشده است</TableCell></TableRow>
                    ) : expenses.map((expense) => (
                        <TableRow key={expense.id}>
                            <TableCell className="font-medium">{expense.category || 'سایر'}</TableCell>
                            <TableCell>{expense.description}</TableCell>
                            <TableCell className="text-destructive">{formatPrice(expense.amount)}</TableCell>
                            <TableCell>{new Date(expense.created_at!).toLocaleString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => onDelete(expense)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
