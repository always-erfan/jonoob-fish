import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Edit, Trash2 } from 'lucide-react'
import type { Category } from 'src/shared/types'

interface CategoriesTableProps {
    categories: Category[]
    isLoading: boolean
    onEdit: (category: Category) => void
    onDelete: (category: Category) => void
}

export function CategoriesTable({ categories, isLoading, onEdit, onDelete }: CategoriesTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>نام</TableHead><TableHead>توضیحات</TableHead><TableHead>وضعیت</TableHead><TableHead className="w-[100px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={4} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : categories.length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="py-8 text-center">هیچ دسته‌بندی‌ای وجود ندارد</TableCell></TableRow>
                    ) : categories.map((category) => (
                        <TableRow key={category.id}>
                            <TableCell className="font-medium">{category.name}</TableCell>
                            <TableCell>{category.description || '-'}</TableCell>
                            <TableCell>{category.active === 1 ? <span className="text-green-600">فعال</span> : <span className="text-destructive">غیرفعال</span>}</TableCell>
                            <TableCell>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => onEdit(category)}><Edit className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" onClick={() => onDelete(category)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
