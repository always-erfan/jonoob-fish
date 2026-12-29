import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { formatPrice } from '@/libs/format'
import type { Shift, ShiftSortField, ShiftSortOrder } from 'src/shared/types'
import { ShiftsHistoryTable } from './ShiftsHistoryTable'
import { ShiftsPagination } from './ShiftsPagination'

interface ShiftsHistorySectionProps {
    shifts: Shift[]
    isLoading: boolean
    page: number
    pageSize: number
    total: number
    totalPages: number
    fromItem: number
    toItem: number
    sortBy: ShiftSortField
    sortOrder: ShiftSortOrder
    onSort: (field: ShiftSortField) => void
    onPageSizeChange: (value: string) => void
    onPageChange: (page: number) => void
    onViewDetails: (shiftId: number) => void
}

export function ShiftsHistorySection({
    shifts,
    isLoading,
    page,
    pageSize,
    total,
    totalPages,
    fromItem,
    toItem,
    sortBy,
    sortOrder,
    onSort,
    onPageSizeChange,
    onPageChange,
    onViewDetails,
}: ShiftsHistorySectionProps) {
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">تاریخچه شیفت‌ها</h2>
                <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">تعداد در صفحه:</span>
                    <Select value={String(pageSize)} onValueChange={onPageSizeChange}>
                        <SelectTrigger className="h-9 w-[88px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[10, 20, 50].map((size) => (
                                <SelectItem key={size} value={String(size)}>
                                    {formatPrice(size)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="data-table-shell">
                <ShiftsHistoryTable
                    shifts={shifts}
                    isLoading={isLoading}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={onSort}
                    onViewDetails={onViewDetails}
                />
                <ShiftsPagination
                    page={page}
                    totalPages={totalPages}
                    fromItem={fromItem}
                    toItem={toItem}
                    total={total}
                    isLoading={isLoading}
                    onPageChange={onPageChange}
                />
            </div>
        </div>
    )
}
