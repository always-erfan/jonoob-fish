import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import type { Category, Product } from 'src/shared/types'
import { ProductRow } from './ProductRow'

interface ProductsTableProps {
    products: Product[]
    categories: Category[]
    isLoading: boolean
    onEdit: (product: Product) => void
    onDelete: (product: Product) => void
}

export function ProductsTable({
    products,
    categories,
    isLoading,
    onEdit,
    onDelete,
}: ProductsTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>نام محصول</TableHead>
                        <TableHead>بارکد</TableHead>
                        <TableHead>دسته‌بندی</TableHead>
                        <TableHead>قیمت فروش</TableHead>
                        <TableHead>موجودی</TableHead>
                        <TableHead>وضعیت</TableHead>
                        <TableHead className="w-[100px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8">
                                در حال بارگذاری...
                            </TableCell>
                        </TableRow>
                    ) : products.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8">
                                محصولی یافت نشد
                            </TableCell>
                        </TableRow>
                    ) : (
                        products.map((product) => {
                            const category = categories.find((c) => c.id === product.category_id)
                            return (
                                <ProductRow
                                    key={product.id}
                                    product={product}
                                    category={category}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                />
                            )
                        })
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
