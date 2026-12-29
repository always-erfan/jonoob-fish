import { useMemo, useState } from 'react'
import { useCategories } from '@/hooks/useCategories'
import { useDeleteTarget } from '@/hooks/useDeleteTarget'
import { useProducts } from '@/hooks/useProducts'
import { productService } from '@/services/product.service'
import type { Product } from 'src/shared/types'
import { filterProducts } from '../helpers'

export function useProductsPage() {
    const { products, isLoading, refresh } = useProducts({ activeOnly: false })
    const { categories } = useCategories()
    const [searchQuery, setSearchQuery] = useState('')
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [showForm, setShowForm] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const deleteTarget = useDeleteTarget<Product>()

    const filteredProducts = useMemo(
        () => filterProducts(products, searchQuery, categoryFilter),
        [products, searchQuery, categoryFilter]
    )

    const handleAdd = () => {
        setEditingProduct(null)
        setShowForm(true)
    }

    const handleEdit = (product: Product) => {
        setEditingProduct(product)
        setShowForm(true)
    }

    const handleDelete = (product: Product) => {
        deleteTarget.request(product)
    }

    const confirmDelete = async () => {
        if (!deleteTarget.target) return
        await productService.deactivate(deleteTarget.target.id!)
        refresh()
        deleteTarget.cancel()
    }

    const handleFormClose = () => {
        setShowForm(false)
        setEditingProduct(null)
        refresh()
    }

    return {
        filteredProducts,
        categories,
        isLoading,
        searchQuery,
        setSearchQuery,
        categoryFilter,
        setCategoryFilter,
        showForm,
        editingProduct,
        handleAdd,
        handleEdit,
        handleDelete,
        confirmDelete,
        handleFormClose,
        deleteDialogOpen: deleteTarget.isOpen,
        productToDelete: deleteTarget.target,
        cancelDelete: deleteTarget.cancel,
    }
}
