import { useState } from 'react'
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
import { CategoryForm } from './CategoryForm'
import { useCategories } from '@/hooks/useCategories'
import { categoryService } from '@/services/category.service'
import { Plus, Edit, Trash2 } from 'lucide-react'
import type { Category } from 'src/shared/types'

export function CategoriesPage() {
    const { categories, isLoading, refresh } = useCategories()
    const [showForm, setShowForm] = useState(false)
    const [editingCategory, setEditingCategory] = useState<Category | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)

    const handleAdd = () => {
        setEditingCategory(null)
        setShowForm(true)
    }

    const handleEdit = (category: Category) => {
        setEditingCategory(category)
        setShowForm(true)
    }

    const handleDelete = (category: Category) => {
        setCategoryToDelete(category)
        setDeleteDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (categoryToDelete) {
            await categoryService.delete(categoryToDelete.id!)
            refresh()
            setDeleteDialogOpen(false)
            setCategoryToDelete(null)
        }
    }

    const handleFormClose = () => {
        setShowForm(false)
        setEditingCategory(null)
        refresh()
    }
    const filteres_categories = categories.filter(c => c.active)
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">دسته‌بندی‌ها</h1>
                    <p className="text-muted-foreground">مدیریت دسته‌بندی محصولات</p>
                </div>
                <Button onClick={handleAdd}>
                    <Plus className="ml-2 h-4 w-4" />
                    دسته‌بندی جدید
                </Button>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>نام</TableHead>
                            <TableHead>توضیحات</TableHead>
                            <TableHead>وضعیت</TableHead>
                            <TableHead className="w-[100px]">عملیات</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8">
                                    در حال بارگذاری...
                                </TableCell>
                            </TableRow>
                        ) : filteres_categories.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8">
                                    هیچ دسته‌بندی‌ای وجود ندارد
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteres_categories.map((category) => (
                                <TableRow key={category.id}>
                                    <TableCell className="font-medium">{category.name}</TableCell>
                                    <TableCell>{category.description || '-'}</TableCell>
                                    <TableCell>
                                        {category.active === 1 ? (
                                            <span className="text-green-600">فعال</span>
                                        ) : (
                                            <span className="text-destructive">غیرفعال</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleEdit(category)}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(category)}
                                                className="text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {showForm && (
                <CategoryForm
                    category={editingCategory}
                    onClose={handleFormClose}
                />
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            آیا می‌خواهید دسته‌بندی &quot;{categoryToDelete?.name}&quot; را حذف کنید؟
                            این عمل قابل بازگشت نیست.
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