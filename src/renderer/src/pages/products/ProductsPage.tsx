import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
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
import { ProductForm } from './ProductForm'
import { useProducts } from '@/hooks/useProducts'
import { useCategories } from '@/hooks/useCategories'
import { productService } from '@/services/product.service'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import type { Product } from 'src/shared/types'

export function ProductsPage() {
    const { products, isLoading, refresh } = useProducts({ activeOnly: false })
    const { categories } = useCategories()
    const [searchQuery, setSearchQuery] = useState('')
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [showForm, setShowForm] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [productToDelete, setProductToDelete] = useState<Product | null>(null)

    const filteredProducts = products.filter((product) => {
        const matchesSearch =
            product.active &&
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.barcode?.includes(searchQuery) ||
            product.sku.toLowerCase().includes(searchQuery.toLowerCase())

        const matchesCategory =
            categoryFilter === 'all' || product.category_id.toString() === categoryFilter

        return matchesSearch && matchesCategory
    })

    const handleAdd = () => {
        setEditingProduct(null)
        setShowForm(true)
    }

    const handleEdit = (product: Product) => {
        setEditingProduct(product)
        setShowForm(true)
    }

    const handleDelete = (product: Product) => {
        setProductToDelete(product)
        setDeleteDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (productToDelete) {
            await productService.deactivate(productToDelete.id!)
            refresh()
            setDeleteDialogOpen(false)
            setProductToDelete(null)
        }
    }

    const handleFormClose = () => {
        setShowForm(false)
        setEditingProduct(null)
        refresh()
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">محصولات</h1>
                    <p className="text-muted-foreground">مدیریت محصولات فروشگاه</p>
                </div>
                <Button onClick={handleAdd}>
                    <Plus className="ml-2 h-4 w-4" />
                    محصول جدید
                </Button>
            </div>

            {/* Filters */}
            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="جستجوی نام، بارکد یا SKU..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pr-10"
                    />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="همه دسته‌بندی‌ها" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">همه دسته‌بندی‌ها</SelectItem>
                        {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id!.toString()}>
                                {category.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Products Table */}
            <div className="rounded-md border">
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
                        ) : filteredProducts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8">
                                    محصولی یافت نشد
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredProducts.map((product) => {
                                const category = categories.find((c) => c.id === product.category_id)
                                return (
                                    <TableRow key={product.id}>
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
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(product)}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(product)}
                                                    className="text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {showForm && (
                <ProductForm
                    product={editingProduct}
                    onClose={handleFormClose}
                />
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            آیا می‌خواهید محصول &quot;{productToDelete?.name}&quot; را حذف کنید؟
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