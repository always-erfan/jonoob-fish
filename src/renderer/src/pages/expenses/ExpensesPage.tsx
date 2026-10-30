import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ExpenseForm } from './ExpenseForm'
import { useShiftStore } from '@/stores/shiftStore'
import { expenseService } from '@/services/expense.service'
import { Plus, Trash2, Receipt } from 'lucide-react'
import type { Expense } from 'src/shared/types'

export function ExpensesPage() {
    const { currentShift } = useShiftStore()
    const [expenses, setExpenses] = useState<Expense[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null)

    useEffect(() => {
        if (currentShift) {
            loadExpenses()
        }
    }, [currentShift])

    const loadExpenses = async () => {
        if (!currentShift) return

        setIsLoading(true)
        const data = await expenseService.getByShift(currentShift.id!)
        setExpenses(data)
        setIsLoading(false)
    }

    const handleAdd = () => {
        setShowForm(true)
    }

    const handleDelete = (expense: Expense) => {
        setExpenseToDelete(expense)
        setDeleteDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (expenseToDelete) {
            await expenseService.delete(expenseToDelete.id!)
            loadExpenses()
            setDeleteDialogOpen(false)
            setExpenseToDelete(null)
        }
    }

    const handleFormClose = () => {
        setShowForm(false)
        loadExpenses()
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

    if (!currentShift) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Receipt className="h-12 w-12 text-muted-foreground opacity-50 mb-4" />
                <p className="text-muted-foreground">
                    برای ثبت هزینه، ابتدا باید یک شیفت باز کنید
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">هزینه‌ها</h1>
                    <p className="text-muted-foreground">ثبت هزینه‌های شیفت جاری</p>
                </div>
                <Button onClick={handleAdd}>
                    <Plus className="ml-2 h-4 w-4" />
                    هزینه جدید
                </Button>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <span className="font-medium">مجموع هزینه‌های شیفت:</span>
                <span className="text-xl font-bold text-primary">
                    {formatPrice(totalExpenses)} تومان
                </span>
            </div>

            {/* Expenses Table */}
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>دسته‌بندی</TableHead>
                            <TableHead>شرح</TableHead>
                            <TableHead>مبلغ</TableHead>
                            <TableHead>زمان ثبت</TableHead>
                            <TableHead className="w-[80px]">عملیات</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    در حال بارگذاری...
                                </TableCell>
                            </TableRow>
                        ) : expenses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    هزینه‌ای ثبت نشده است
                                </TableCell>
                            </TableRow>
                        ) : (
                            expenses.map((expense) => (
                                <TableRow key={expense.id}>
                                    <TableCell className="font-medium">
                                        {expense.category || 'سایر'}
                                    </TableCell>
                                    <TableCell>{expense.description}</TableCell>
                                    <TableCell className="text-destructive">
                                        {formatPrice(expense.amount)}
                                    </TableCell>
                                    <TableCell>
                                        {new Date(expense.created_at!).toLocaleString('fa-IR', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDelete(expense)}
                                            className="text-destructive"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {showForm && <ExpenseForm onClose={handleFormClose} />}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            آیا می‌خواهید این هزینه را حذف کنید؟
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>حذف</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}