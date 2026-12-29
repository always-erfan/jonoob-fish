import { useEffect, useState } from 'react'
import { productService } from '@/services/product.service'
import { categoryService } from '@/services/category.service'
import type { Product, Category } from 'src/shared/types'

export function useProductGrid() {
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')

    useEffect(() => {
        void productService.getAllActive().then(setProducts)
        void categoryService.getAll().then((data) => setCategories(data.filter((item) => item.active)))
    }, [])

    useEffect(() => {
        const handleSearchShortcut = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null
            const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
            if (event.key === '/' && !isTyping) {
                event.preventDefault()
                document.getElementById('pos-product-search')?.focus()
            }
        }
        window.addEventListener('keydown', handleSearchShortcut)
        return () => window.removeEventListener('keydown', handleSearchShortcut)
    }, [])

    const filteredProducts = products.filter((product) => {
        const matchesCategory = !selectedCategory || product.category_id === selectedCategory
        const matchesSearch = !searchQuery ||
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.barcode?.includes(searchQuery)
        return matchesCategory && matchesSearch
    })

    return { categories, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery, filteredProducts }
}
