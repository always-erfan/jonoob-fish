import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { PageHeader } from '@/components/common/PageHeader'
import { Plus } from 'lucide-react'
import { ProductForm } from './ProductForm'
import { ProductFilters } from './components/ProductFilters'
import { ProductsTable } from './components/ProductsTable'
import { useProductsPage } from './hooks/useProductsPage'

export function ProductsPage() {
    const state = useProductsPage()

    return (
        <div className="space-y-6">
            <PageHeader
                title="محصولات"
                description="مدیریت محصولات فروشگاه"
                actions={
                    <Button onClick={state.handleAdd}>
                        <Plus className="ml-2 h-4 w-4" />
                        محصول جدید
                    </Button>
                }
            />

            <ProductFilters
                searchQuery={state.searchQuery}
                onSearchChange={state.setSearchQuery}
                categoryFilter={state.categoryFilter}
                onCategoryChange={state.setCategoryFilter}
                categories={state.categories}
            />

            <ProductsTable
                products={state.filteredProducts}
                categories={state.categories}
                isLoading={state.isLoading}
                onEdit={state.handleEdit}
                onDelete={state.handleDelete}
            />

            {state.showForm && (
                <ProductForm product={state.editingProduct} onClose={state.handleFormClose} />
            )}

            <ConfirmDialog
                open={state.deleteDialogOpen}
                onOpenChange={(open) => {
                    if (!open) state.cancelDelete()
                }}
                title="آیا مطمئن هستید؟"
                description={
                    <>
                        آیا می‌خواهید محصول &quot;{state.productToDelete?.name}&quot; را حذف کنید؟
                        این عمل قابل بازگشت نیست.
                    </>
                }
                confirmLabel="حذف"
                cancelLabel="انصراف"
                onConfirm={state.confirmDelete}
            />
        </div>
    )
}
