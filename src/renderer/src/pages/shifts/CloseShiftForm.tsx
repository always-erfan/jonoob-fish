import { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useShiftStore } from '@/stores/shiftStore'
import { formatPrice } from '@/libs/format'
import type { Shift } from 'src/shared/types'
import { useCloseShiftReport } from './useCloseShiftReport'
import { CloseShiftSummary } from './components/CloseShiftSummary'

interface CloseShiftFormProps {
    shift: Shift
    onClose: () => void
}

export function CloseShiftForm({ shift, onClose }: CloseShiftFormProps) {
    const { closeShift } = useShiftStore()
    const [closingCash, setClosingCash] = useState<number>(0)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const { report, expectedCash, cashReceived, cashExpenses } = useCloseShiftReport(shift)

    const handleSubmit = async () => {
        setIsSubmitting(true)
        const success = await closeShift(closingCash, expectedCash)
        setIsSubmitting(false)
        if (success) {
            onClose()
        }
    }

    const difference = closingCash - expectedCash

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>بستن شیفت</DialogTitle>
                    <DialogDescription>
                        موجودی نقدی صندوق را شمارش و وارد کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <CloseShiftSummary
                        shift={shift}
                        report={report}
                        expectedCash={expectedCash}
                        cashReceived={cashReceived}
                        cashExpenses={cashExpenses}
                    />

                    <div className="space-y-2">
                        <Label htmlFor="closingCash">موجودی شمارش شده (تومان)</Label>
                        <Input
                            id="closingCash"
                            type="number"
                            value={closingCash}
                            onChange={(e) => setClosingCash(Number(e.target.value))}
                            min={0}
                            autoFocus
                        />
                    </div>

                    {difference !== 0 && (
                        <div
                            className={`p-3 rounded-lg text-sm ${difference < 0
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-green-500/10 text-green-600'
                                }`}
                        >
                            {difference < 0 ? 'کسری صندوق' : 'اضافی صندوق'}: {formatPrice(Math.abs(difference))} تومان
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        انصراف
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? 'در حال بستن...' : 'بستن شیفت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
