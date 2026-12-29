import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Sunrise, Sunset } from 'lucide-react'
import type { ShiftType } from 'src/shared/types'

interface ShiftTypeSelectorProps {
    value: ShiftType
    onChange: (value: ShiftType) => void
}

const SHIFT_TYPE_OPTIONS = [
    { value: 'morning' as const, label: 'شیفت صبح', icon: Sunrise },
    { value: 'evening' as const, label: 'شیفت عصر', icon: Sunset },
]

export function ShiftTypeSelector({ value, onChange }: ShiftTypeSelectorProps) {
    return (
        <div className="space-y-2">
            <Label>نوع شیفت</Label>
            <RadioGroup value={value} onValueChange={(next) => onChange(next as ShiftType)}>
                {SHIFT_TYPE_OPTIONS.map(({ value: optionValue, label, icon: Icon }) => (
                    <div
                        key={optionValue}
                        className="flex items-center space-x-2 space-x-reverse"
                    >
                        <RadioGroupItem value={optionValue} id={optionValue} />
                        <Label
                            htmlFor={optionValue}
                            className="flex items-center gap-2 cursor-pointer"
                        >
                            <Icon className="h-4 w-4" />
                            {label}
                        </Label>
                    </div>
                ))}
            </RadioGroup>
        </div>
    )
}
