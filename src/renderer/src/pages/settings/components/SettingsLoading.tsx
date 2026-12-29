import { Loader2 } from 'lucide-react'

export function SettingsLoading() {
    return (
        <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">در حال بارگذاری تنظیمات...</p>
        </div>
    )
}
