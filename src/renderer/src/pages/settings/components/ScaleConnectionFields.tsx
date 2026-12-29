import type { ScaleConfig, ScalePortInfo } from 'src/shared/types'
import type { ScaleChangeHandler } from '../types'
import { BaudRateField } from './BaudRateField'
import { SerialPortField } from './SerialPortField'

interface ScaleConnectionFieldsProps {
    settings: ScaleConfig
    availablePorts: ScalePortInfo[]
    onChange: ScaleChangeHandler
}

export function ScaleConnectionFields({
    settings,
    availablePorts,
    onChange,
}: ScaleConnectionFieldsProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <SerialPortField
                value={settings.port}
                disabled={settings.useSimulator}
                availablePorts={availablePorts}
                onChange={(value) => onChange('port', value)}
            />
            <BaudRateField
                value={settings.baudRate}
                disabled={settings.useSimulator}
                onChange={(value) => onChange('baudRate', value)}
            />
        </div>
    )
}
