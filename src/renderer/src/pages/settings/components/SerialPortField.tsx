import { Input } from '@/components/ui/input'
import { cn } from '@/libs/utils'
import { Usb } from 'lucide-react'
import type { ScalePortInfo } from 'src/shared/types'
import { SettingsField } from '../SettingsSection'
import { settingsInputClass } from '../settingsStyles'

interface SerialPortFieldProps {
    value: string
    disabled: boolean
    availablePorts: ScalePortInfo[]
    onChange: (value: string) => void
}

export function SerialPortField({
    value,
    disabled,
    availablePorts,
    onChange,
}: SerialPortFieldProps) {
    return (
        <SettingsField label="پورت سریال" htmlFor="port" hint="AUTO برای تشخیص خودکار" icon={Usb}>
            <Input
                id="port"
                list="scale-ports"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                dir="ltr"
                placeholder="AUTO"
                className={cn(
                    settingsInputClass,
                    'text-left font-mono disabled:cursor-not-allowed disabled:opacity-60'
                )}
            />
            <datalist id="scale-ports">
                {availablePorts.map((port) => (
                    <option key={port.path} value={port.path} />
                ))}
            </datalist>
        </SettingsField>
    )
}
