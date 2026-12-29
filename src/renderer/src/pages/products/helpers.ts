import type { Product } from 'src/shared/types'

export function filterProducts(
    products: Product[],
    searchQuery: string,
    categoryFilter: string
): Product[] {
    return products.filter((product) => {
        const matchesSearch =
            (product.active &&
                product.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
            product.barcode?.includes(searchQuery) ||
            product.sku.toLowerCase().includes(searchQuery.toLowerCase())

        const matchesCategory =
            categoryFilter === 'all' || product.category_id.toString() === categoryFilter

        return matchesSearch && matchesCategory
    })
}
