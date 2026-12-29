import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Search } from 'lucide-react'
import type { Category } from 'src/shared/types'

interface ProductFiltersProps {
    searchQuery: string
    onSearchChange: (value: string) => void
    categoryFilter: string
    onCategoryChange: (value: string) => void
    categories: Category[]
}

export function ProductFilters({
    searchQuery,
    onSearchChange,
    categoryFilter,
    onCategoryChange,
    categories,
}: ProductFiltersProps) {
    return (
        <div className="flex gap-4">
            <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="جستجوی نام، بارکد یا SKU..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="pr-10"
                />
            </div>
            <Select value={categoryFilter} onValueChange={onCategoryChange}>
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
    )
}
