import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProductCard } from './ProductCard'
import { productService } from '@/services/product.service'
import { categoryService } from '@/services/category.service'
import type { Product, Category } from 'src/shared/types'
import { Search } from 'lucide-react'

export function ProductGrid() {
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const searchRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        loadProducts()
        loadCategories()
    }, [])

    useEffect(() => {
        const handleSearchShortcut = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null
            const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
            if (event.key === '/' && !isTyping) {
                event.preventDefault()
                searchRef.current?.focus()
            }
        }
        window.addEventListener('keydown', handleSearchShortcut)
        return () => window.removeEventListener('keydown', handleSearchShortcut)
    }, [])

    const loadProducts = async () => {
        const data = await productService.getAllActive()
        setProducts(data)
    }

    const loadCategories = async () => {
        const data = await categoryService.getAll()
        const cat = data.filter(i => i.active)
        setCategories(cat)
    }

    const filteredProducts = products.filter((product) => {
        const matchesCategory = !selectedCategory || product.category_id === selectedCategory
        const matchesSearch =
            !searchQuery ||
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.barcode?.includes(searchQuery)

        return matchesCategory && matchesSearch
    })

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            {/* Search & Filter */}
            <div className="mb-3 flex shrink-0 gap-2">
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        ref={searchRef}
                        placeholder="جستجوی محصول یا بارکد..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-11 rounded-xl bg-slate-50 pr-10 text-sm"
                    />
                </div>
            </div>

            {/* Category Filter */}
            <div className="mb-3 flex shrink-0 gap-2 overflow-x-auto pb-2">
                <Button
                    variant={!selectedCategory ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(null)}
                >
                    همه
                </Button>
                {categories.map((category) => (
                    <Button
                        key={category.id}
                        variant={selectedCategory === category.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedCategory(category.id!)}
                    >
                        {category.name}
                    </Button>
                ))}
            </div>

            {/* Products Grid */}
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4">
                    {filteredProducts.length > 0 ? filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    )) : <div className="col-span-full flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">محصولی با این مشخصات پیدا نشد</div>}
                </div>
            </div>
        </div>
    )
}