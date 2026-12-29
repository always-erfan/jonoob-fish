import { TableHead } from '@/components/ui/table'
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react'
import type { ShiftSortField, ShiftSortOrder } from 'src/shared/types'

interface SortableHeadProps {
    field: ShiftSortField
    label: string
    sortBy: ShiftSortField
    sortOrder: ShiftSortOrder
    onSort: (field: ShiftSortField) => void
}

export function SortableHead({ field, label, sortBy, sortOrder, onSort }: SortableHeadProps) {
    const active = sortBy === field
    return (
        <TableHead aria-sort={active ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}>
            <button
                type="button"
                onClick={() => onSort(field)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-foreground"
            >
                {label}
                {active ? (
                    sortOrder === 'asc' ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                    )
                ) : (
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                )}
            </button>
        </TableHead>
    )
}
