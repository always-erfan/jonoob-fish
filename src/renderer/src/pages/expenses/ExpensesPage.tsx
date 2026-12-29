import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { formatPrice } from '@/libs/format'
import { Plus, Receipt } from 'lucide-react'
import { ExpenseForm } from './ExpenseForm'
import { useExpenses } from './hooks/useExpenses'
import { ExpensesTable } from './components/ExpensesTable'

export function ExpensesPage() {
    const e = useExpenses()
    if (!e.currentShift) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Receipt className="mb-4 h-12 w-12 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">برای ثبت هزینه، ابتدا باید یک شیفت باز کنید</p>
            </div>
        )
    }
    const totalExpenses = e.expenses.reduce((sum, expense) => sum + expense.amount, 0)
    return (
        <div className="space-y-6">
            <PageHeader title="هزینه‌ها" description="ثبت هزینه‌های شیفت جاری"
                actions={<Button onClick={() => e.setShowForm(true)}><Plus className="ml-2 h-4 w-4" />هزینه جدید</Button>} />
            <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                <span className="font-medium">مجموع هزینه‌های شیفت:</span>
                <span className="text-xl font-bold text-primary">{formatPrice(totalExpenses)} تومان</span>
            </div>
            <ExpensesTable expenses={e.expenses} isLoading={e.isLoading} onDelete={e.setExpenseToDelete} />
            {e.showForm && <ExpenseForm onClose={e.closeForm} />}
            <ConfirmDialog
                open={Boolean(e.expenseToDelete)}
                onOpenChange={(open) => !open && e.setExpenseToDelete(null)}
                title="آیا مطمئن هستید؟"
                description="آیا می‌خواهید این هزینه را حذف کنید؟"
                confirmLabel="حذف"
                onConfirm={e.confirmDelete}
            />
        </div>
    )
}
