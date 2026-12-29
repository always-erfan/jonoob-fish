import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Plus } from 'lucide-react'
import { CategoryForm } from './CategoryForm'
import { useCategoriesPage } from './hooks/useCategoriesPage'
import { CategoriesTable } from './components/CategoriesTable'

export function CategoriesPage() {
    const c = useCategoriesPage()
    return (
        <div className="space-y-6">
            <PageHeader title="دسته‌بندی‌ها" description="مدیریت دسته‌بندی محصولات"
                actions={<Button onClick={c.add}><Plus className="ml-2 h-4 w-4" />دسته‌بندی جدید</Button>} />
            <CategoriesTable categories={c.categories} isLoading={c.isLoading} onEdit={c.edit} onDelete={c.setCategoryToDelete} />
            {c.showForm && <CategoryForm category={c.editingCategory} onClose={c.closeForm} />}
            <ConfirmDialog
                open={Boolean(c.categoryToDelete)}
                onOpenChange={(open) => !open && c.setCategoryToDelete(null)}
                title="آیا مطمئن هستید؟"
                description={`آیا می‌خواهید دسته‌بندی "${c.categoryToDelete?.name ?? ''}" را حذف کنید؟ این عمل قابل بازگشت نیست.`}
                confirmLabel="حذف"
                onConfirm={c.confirmDelete}
            />
        </div>
    )
}
