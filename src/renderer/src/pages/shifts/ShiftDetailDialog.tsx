import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FileText } from 'lucide-react'
import { formatDateTime } from '@/libs/format'
import type { Shift } from 'src/shared/types'
import { useShiftDetail } from './useShiftDetail'
import { ShiftDetailContent } from './components/ShiftDetailContent'

interface ShiftDetailDialogProps {
    shiftId: number
    onClose: () => void
}

function ShiftDetailHeader({ shift }: { shift: Shift | undefined }) {
    return (
        <DialogHeader className="text-right sm:text-right">
            <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                جزئیات شیفت {shift?.id ? `#${shift.id}` : ''}
            </DialogTitle>
            <DialogDescription>
                {shift
                    ? `${shift.type === 'morning' ? 'شیفت صبح' : 'شیفت عصر'} • ${formatDateTime(shift.start_time)}${shift.end_time ? ` تا ${formatDateTime(shift.end_time)}` : ' (در حال اجرا)'}`
                    : 'مشاهده گزارش و وقایع شیفت'}
            </DialogDescription>
        </DialogHeader>
    )
}

export function ShiftDetailDialog({ shiftId, onClose }: ShiftDetailDialogProps) {
    const { detail, isLoading, error, expandedInvoiceId, toggleInvoice } = useShiftDetail(shiftId)
    const shift = detail?.shift

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto" dir="rtl">
                <ShiftDetailHeader shift={shift} />

                {isLoading ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                        در حال بارگذاری جزئیات شیفت...
                    </div>
                ) : error ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                ) : detail && shift ? (
                    <ShiftDetailContent
                        detail={detail}
                        shift={shift}
                        expandedInvoiceId={expandedInvoiceId}
                        onToggleInvoice={toggleInvoice}
                    />
                ) : null}

                <DialogFooter className="sm:justify-start">
                    <Button variant="outline" onClick={onClose}>
                        بستن
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
