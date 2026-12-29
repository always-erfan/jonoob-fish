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
import type { ShiftType } from 'src/shared/types'
import { ShiftTypeSelector } from './components/ShiftTypeSelector'

interface OpenShiftFormProps {
    onClose: () => void
}

export function OpenShiftForm({ onClose }: OpenShiftFormProps) {
    const { openShift } = useShiftStore()
    const [shiftType, setShiftType] = useState<ShiftType>('morning')
    const [openingCash, setOpeningCash] = useState<number>(0)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async () => {
        setIsSubmitting(true)
        const success = await openShift(shiftType, openingCash)
        setIsSubmitting(false)
        if (success) {
            onClose()
        }
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>باز کردن شیفت جدید</DialogTitle>
                    <DialogDescription>
                        نوع شیفت و موجودی اولیه صندوق را مشخص کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <ShiftTypeSelector value={shiftType} onChange={setShiftType} />

                    <div className="space-y-2">
                        <Label htmlFor="openingCash">موجودی اولیه صندوق (تومان)</Label>
                        <Input
                            id="openingCash"
                            type="number"
                            value={openingCash}
                            onChange={(e) => setOpeningCash(Number(e.target.value))}
                            min={0}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        انصراف
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? 'در حال باز کردن...' : 'باز کردن شیفت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
