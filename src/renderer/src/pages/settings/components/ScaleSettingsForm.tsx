import type { ScaleConfig, ScalePortInfo } from 'src/shared/types'
import type { ScaleChangeHandler } from '../types'
import { DetectedPortsPanel } from './DetectedPortsPanel'
import { ScaleConnectionFields } from './ScaleConnectionFields'
import { SimulatorToggle } from './SimulatorToggle'

interface ScaleSettingsFormProps {
    settings: ScaleConfig
    availablePorts: ScalePortInfo[]
    isLoadingPorts: boolean
    onChange: ScaleChangeHandler
    onRefreshPorts: () => void
}

export function ScaleSettingsForm({
    settings,
    availablePorts,
    isLoadingPorts,
    onChange,
    onRefreshPorts,
}: ScaleSettingsFormProps) {
    return (
        <div className="space-y-5">
            <SimulatorToggle
                checked={settings.useSimulator}
                onCheckedChange={(checked) => onChange('useSimulator', checked)}
            />
            <ScaleConnectionFields
                settings={settings}
                availablePorts={availablePorts}
                onChange={onChange}
            />
            <DetectedPortsPanel
                useSimulator={settings.useSimulator}
                availablePorts={availablePorts}
                isLoadingPorts={isLoadingPorts}
                selectedPort={settings.port}
                onSelect={(port) => onChange('port', port)}
                onRefresh={onRefreshPorts}
            />
        </div>
    )
}
