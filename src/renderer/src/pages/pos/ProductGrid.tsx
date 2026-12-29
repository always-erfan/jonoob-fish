import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProductCard } from './ProductCard'
import { useProductGrid } from './hooks/useProductGrid'
import { Search } from 'lucide-react'

export function ProductGrid() {
    const g = useProductGrid()
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-3 flex shrink-0 gap-2">
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="pos-product-search" placeholder="جستجوی محصول یا بارکد..." value={g.searchQuery} onChange={(e) => g.setSearchQuery(e.target.value)} className="h-11 rounded-xl bg-slate-50 pr-10 text-sm" />
                </div>
            </div>
            <div className="mb-3 flex shrink-0 gap-2 overflow-x-auto pb-2">
                <Button variant={!g.selectedCategory ? 'default' : 'outline'} size="sm" onClick={() => g.setSelectedCategory(null)}>همه</Button>
                {g.categories.map((category) => (
                    <Button key={category.id} variant={g.selectedCategory === category.id ? 'default' : 'outline'} size="sm" onClick={() => g.setSelectedCategory(category.id!)}>
                        {category.name}
                    </Button>
                ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4">
                    {g.filteredProducts.length > 0 ? g.filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    )) : (
                        <div className="col-span-full flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
                            محصولی با این مشخصات پیدا نشد
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
