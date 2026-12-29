import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select'
import { FileText } from 'lucide-react'
import type { Shift } from 'src/shared/types'
import { formatDateTime } from '@/libs/format'

interface ShiftSelectorCardProps {
    shifts: Shift[]
    selectedShiftId: string
    onSelectShift: (shiftId: string) => void
}

export function ShiftSelectorCard({
    shifts,
    selectedShiftId,
    onSelectShift
}: ShiftSelectorCardProps) {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    <CardTitle className="text-lg">انتخاب شیفت</CardTitle>
                </div>
            </CardHeader>
            <CardContent>
                <Select value={selectedShiftId} onValueChange={onSelectShift}>
                    <SelectTrigger>
                        <SelectValue placeholder="انتخاب شیفت" />
                    </SelectTrigger>
                    <SelectContent>
                        {shifts.map((shift) => (
                            <SelectItem key={shift.id} value={shift.id!.toString()}>
                                شیفت {shift.type === 'morning' ? 'صبح' : 'عصر'} -{' '}
                                {formatDateTime(shift.start_time)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>
    )
}
