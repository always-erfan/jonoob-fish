import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Shift, ShiftSortField, ShiftSortOrder } from 'src/shared/types'
import { ShiftRow } from './ShiftRow'
import { SortableHead } from './SortableHead'

export interface ShiftsHistoryTableProps {
    shifts: Shift[]
    isLoading: boolean
    sortBy: ShiftSortField
    sortOrder: ShiftSortOrder
    onSort: (field: ShiftSortField) => void
    onViewDetails: (shiftId: number) => void
}

const SORT_COLUMNS: Array<{ field: ShiftSortField; label: string }> = [
    { field: 'type', label: 'نوع شیفت' },
    { field: 'start_time', label: 'زمان شروع' },
    { field: 'end_time', label: 'زمان پایان' },
    { field: 'opening_cash', label: 'موجودی اولیه' },
    { field: 'closing_cash', label: 'موجودی نهایی' },
    { field: 'difference', label: 'اختلاف' },
    { field: 'status', label: 'وضعیت' },
]

export function ShiftsHistoryTable({
    shifts,
    isLoading,
    sortBy,
    sortOrder,
    onSort,
    onViewDetails,
}: ShiftsHistoryTableProps) {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {SORT_COLUMNS.map((column) => (
                        <SortableHead
                            key={column.field}
                            field={column.field}
                            label={column.label}
                            sortBy={sortBy}
                            sortOrder={sortOrder}
                            onSort={onSort}
                        />
                    ))}
                    <TableHead>عملیات</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                    <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                            در حال بارگذاری...
                        </TableCell>
                    </TableRow>
                ) : shifts.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                            شیفتی ثبت نشده است
                        </TableCell>
                    </TableRow>
                ) : (
                    shifts.map((shift) => (
                        <ShiftRow key={shift.id} shift={shift} onViewDetails={onViewDetails} />
                    ))
                )}
            </TableBody>
        </Table>
    )
}
