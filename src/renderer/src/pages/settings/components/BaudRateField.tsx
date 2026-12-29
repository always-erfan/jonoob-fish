import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { cn } from '@/libs/utils'
import { Gauge } from 'lucide-react'
import { BAUD_RATES } from '../helpers'
import { SettingsField } from '../SettingsSection'
import { settingsInputClass } from '../settingsStyles'

interface BaudRateFieldProps {
    value: number
    disabled: boolean
    onChange: (value: number) => void
}

export function BaudRateField({ value, disabled, onChange }: BaudRateFieldProps) {
    return (
        <SettingsField label="نرخ انتقال (Baud Rate)" htmlFor="baudRate" hint="پیش‌فرض: 9600" icon={Gauge}>
            <Select
                value={String(value)}
                onValueChange={(selected) => onChange(Number(selected))}
                disabled={disabled}
            >
                <SelectTrigger
                    id="baudRate"
                    dir="ltr"
                    className={cn(
                        settingsInputClass,
                        'text-left font-mono disabled:cursor-not-allowed disabled:opacity-60'
                    )}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {BAUD_RATES.map((rate) => (
                        <SelectItem key={rate} value={String(rate)} className="font-mono">
                            {rate}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </SettingsField>
    )
}
