import { Button } from '@/components/ui/button'
import { cn } from '@/libs/utils'
import { Cable, RefreshCw } from 'lucide-react'
import type { ScalePortInfo } from 'src/shared/types'
import { DetectedPortsContent } from './DetectedPortsContent'

interface DetectedPortsPanelProps {
    useSimulator: boolean
    availablePorts: ScalePortInfo[]
    isLoadingPorts: boolean
    selectedPort: string
    onSelect: (port: string) => void
    onRefresh: () => void
}

export function DetectedPortsPanel({
    useSimulator,
    availablePorts,
    isLoadingPorts,
    selectedPort,
    onSelect,
    onRefresh,
}: DetectedPortsPanelProps) {
    return (
        <div className="rounded-xl border border-dashed border-border bg-secondary/20 px-3.5 py-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                    <Cable className="h-3.5 w-3.5 text-muted-foreground" />
                    پورت‌های شناسایی‌شده
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRefresh}
                    disabled={isLoadingPorts || useSimulator}
                    className="h-7 rounded-lg px-2 text-[10px]"
                >
                    <RefreshCw className={cn('h-3 w-3', isLoadingPorts && 'animate-spin')} />
                    بروزرسانی
                </Button>
            </div>
            <DetectedPortsContent
                useSimulator={useSimulator}
                availablePorts={availablePorts}
                isLoadingPorts={isLoadingPorts}
                selectedPort={selectedPort}
                onSelect={onSelect}
            />
        </div>
    )
}
