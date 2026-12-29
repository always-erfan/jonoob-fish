import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import type { Category } from 'src/shared/types'

interface ProductCategoryFieldProps {
    value: string
    categories: Category[]
    hasError?: boolean
    onChange: (value: string) => void
}

export function ProductCategoryField({
    value,
    categories,
    hasError,
    onChange,
}: ProductCategoryFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor="category_id">دسته‌بندی</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger>
                    <SelectValue placeholder="انتخاب دسته‌بندی" />
                </SelectTrigger>
                <SelectContent>
                    {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id!.toString()}>
                            {category.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {hasError && <p className="text-sm text-destructive">دسته‌بندی الزامی است</p>}
        </div>
    )
}
