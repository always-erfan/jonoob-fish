import { Card, CardContent } from '@/components/ui/card'
import { useScaleStore } from '@/stores/scaleStore'
import { Scale, Wifi, WifiOff } from 'lucide-react'

export function ScaleDisplay() {
    const { isConnected, weight, isStable } = useScaleStore()

    const formatWeight = (weight: number) => {
        return weight.toFixed(3)
    }

    return (
        <Card className="shrink-0 overflow-hidden rounded-2xl border-border shadow-none">
            <CardContent className="p-3 md:p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Scale className="h-5 w-5" />
                        <span className="font-medium">ترازو</span>
                    </div>
                    <div className="flex items-center gap-1">
                        {isConnected ? (
                            <>
                                <Wifi className="h-4 w-4 text-green-500" />
                                <span className="text-xs text-green-500">متصل</span>
                            </>
                        ) : (
                            <>
                                <WifiOff className="h-4 w-4 text-destructive" />
                                <span className="text-xs text-destructive">قطع</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="mt-3 text-center">
                    <div className="text-2xl font-extrabold tracking-tight text-primary tabular-nums md:text-3xl">
                        {formatWeight(weight)} کیلوگرم
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                        {isStable ? '✓ وزن تثبیت شده' : 'در حال توزین...'}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}