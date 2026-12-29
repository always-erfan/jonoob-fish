import { useState } from 'react'
import { useCategories } from '@/hooks/useCategories'
import { categoryService } from '@/services/category.service'
import type { Category } from 'src/shared/types'

export function useCategoriesPage() {
    const { categories, isLoading, refresh } = useCategories()
    const [showForm, setShowForm] = useState(false)
    const [editingCategory, setEditingCategory] = useState<Category | null>(null)
    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)

    const add = () => { setEditingCategory(null); setShowForm(true) }
    const edit = (category: Category) => { setEditingCategory(category); setShowForm(true) }
    const confirmDelete = async () => {
        if (!categoryToDelete) return
        await categoryService.delete(categoryToDelete.id!)
        refresh()
        setCategoryToDelete(null)
    }
    const closeForm = () => { setShowForm(false); setEditingCategory(null); refresh() }

    return {
        categories: categories.filter((category) => category.active),
        isLoading, showForm, editingCategory, categoryToDelete, setCategoryToDelete,
        add, edit, confirmDelete, closeForm
    }
}
