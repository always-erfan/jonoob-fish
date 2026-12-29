import { cn } from '@/libs/utils'
import { Usb } from 'lucide-react'
import type { ScalePortInfo } from 'src/shared/types'

interface DetectedPortsContentProps {
    useSimulator: boolean
    availablePorts: ScalePortInfo[]
    isLoadingPorts: boolean
    selectedPort: string
    onSelect: (port: string) => void
}

export function DetectedPortsContent({
    useSimulator,
    availablePorts,
    isLoadingPorts,
    selectedPort,
    onSelect,
}: DetectedPortsContentProps) {
    if (useSimulator) {
        return (
            <p className="text-[10px] leading-5 text-muted-foreground">
                حالت شبیه‌ساز فعال است؛ نیازی به انتخاب پورت نیست.
            </p>
        )
    }

    if (availablePorts.length === 0) {
        return (
            <p className="text-[10px] leading-5 text-muted-foreground">
                {isLoadingPorts
                    ? 'در حال شناسایی پورت‌ها...'
                    : 'پورتی شناسایی نشد. می‌توانید نام پورت را دستی وارد کنید.'}
            </p>
        )
    }

    return (
        <div className="flex flex-wrap gap-2">
            {availablePorts.map((port) => {
                const isSelected = selectedPort === port.path
                return (
                    <button
                        key={port.path}
                        type="button"
                        onClick={() => onSelect(port.path)}
                        className={cn(
                            'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] transition-colors',
                            isSelected
                                ? 'border-primary/30 bg-primary/10 text-primary'
                                : 'border-border bg-card text-foreground hover:border-primary/25 hover:bg-primary/5'
                        )}
                    >
                        <Usb className="h-3 w-3" />
                        <span dir="ltr" className="font-mono">
                            {port.path}
                        </span>
                        {port.manufacturer && (
                            <span className="text-muted-foreground">{port.manufacturer}</span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
