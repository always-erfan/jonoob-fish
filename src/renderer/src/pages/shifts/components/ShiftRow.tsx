import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { TableCell, TableRow } from '@/components/ui/table'
import { Eye } from 'lucide-react'
import { formatDateTime, formatPrice } from '@/libs/format'
import type { Shift } from 'src/shared/types'

interface ShiftRowProps {
    shift: Shift
    onViewDetails: (shiftId: number) => void
}

export function ShiftRow({ shift, onViewDetails }: ShiftRowProps) {
    const closingCash = shift.closing_cash ?? null
    const expectedCash = shift.expected_cash ?? null
    const difference =
        closingCash !== null && expectedCash !== null ? closingCash - expectedCash : null

    const differenceClassName =
        difference === null
            ? ''
            : difference < 0
                ? 'text-destructive'
                : difference > 0
                    ? 'text-green-600'
                    : ''

    return (
        <TableRow>
            <TableCell>{shift.type === 'morning' ? 'صبح' : 'عصر'}</TableCell>
            <TableCell>{formatDateTime(shift.start_time)}</TableCell>
            <TableCell>{shift.end_time ? formatDateTime(shift.end_time) : '-'}</TableCell>
            <TableCell>{formatPrice(shift.opening_cash)}</TableCell>
            <TableCell>{closingCash !== null ? formatPrice(closingCash) : '-'}</TableCell>
            <TableCell>
                {difference !== null ? (
                    <span className={differenceClassName}>{formatPrice(difference)}</span>
                ) : (
                    '-'
                )}
            </TableCell>
            <TableCell>
                {shift.status === 'open' ? (
                    <Badge variant="default">باز</Badge>
                ) : (
                    <Badge variant="secondary">بسته</Badge>
                )}
            </TableCell>
            <TableCell>
                <Button variant="outline" size="sm" onClick={() => onViewDetails(shift.id!)}>
                    <Eye className="h-4 w-4" />
                    جزئیات
                </Button>
            </TableCell>
        </TableRow>
    )
}
