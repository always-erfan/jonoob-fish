import { Button } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { formatPrice } from '@/libs/format'
import { Edit, Trash2 } from 'lucide-react'
import type { Category, Product } from 'src/shared/types'

interface ProductRowProps {
    product: Product
    category: Category | undefined
    onEdit: (product: Product) => void
    onDelete: (product: Product) => void
}

export function ProductRow({ product, category, onEdit, onDelete }: ProductRowProps) {
    return (
        <TableRow>
            <TableCell className="font-medium">{product.name}</TableCell>
            <TableCell>{product.barcode || '-'}</TableCell>
            <TableCell>{category?.name || '-'}</TableCell>
            <TableCell>{formatPrice(product.sale_price)}</TableCell>
            <TableCell>
                <span className={product.current_stock <= product.min_stock ? 'text-destructive' : ''}>
                    {product.current_stock} {product.unit}
                </span>
            </TableCell>
            <TableCell>
                {product.active === 1 ? (
                    <span className="text-green-600">فعال</span>
                ) : (
                    <span className="text-destructive">غیرفعال</span>
                )}
            </TableCell>
            <TableCell>
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(product)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(product)}
                        className="text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    )
}
