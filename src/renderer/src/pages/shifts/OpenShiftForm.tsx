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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useShiftStore } from '@/stores/shiftStore'
import { Sunrise, Sunset } from 'lucide-react'

interface OpenShiftFormProps {
    onClose: () => void
}

export function OpenShiftForm({ onClose }: OpenShiftFormProps) {
    const { openShift } = useShiftStore()
    const [shiftType, setShiftType] = useState<'morning' | 'evening'>('morning')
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
                    <div className="space-y-2">
                        <Label>نوع شیفت</Label>
                        <RadioGroup
                            value={shiftType}
                            onValueChange={(value) => setShiftType(value as 'morning' | 'evening')}
                        >
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <RadioGroupItem value="morning" id="morning" />
                                <Label htmlFor="morning" className="flex items-center gap-2 cursor-pointer">
                                    <Sunrise className="h-4 w-4" />
                                    شیفت صبح
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <RadioGroupItem value="evening" id="evening" />
                                <Label htmlFor="evening" className="flex items-center gap-2 cursor-pointer">
                                    <Sunset className="h-4 w-4" />
                                    شیفت عصر
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>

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