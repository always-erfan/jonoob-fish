import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, Save, Settings2 } from 'lucide-react'
import { APP_VERSION } from '../helpers'

interface SettingsHeaderProps {
    isSaving: boolean
    onSave: () => void | Promise<void>
}

export function SettingsHeader({ isSaving, onSave }: SettingsHeaderProps) {
    return (
        <header className="relative overflow-hidden rounded-3xl border border-border bg-card px-5 py-5 shadow-sm md:px-7">
            <div className="pointer-events-none absolute -left-16 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 right-10 h-40 w-40 rounded-full bg-accent/60 blur-3xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
                        <Settings2 className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="page-heading">تنظیمات</h1>
                            <Badge
                                variant="secondary"
                                className="rounded-full bg-primary/10 text-[10px] text-primary hover:bg-primary/10"
                            >
                                نسخه {APP_VERSION}
                            </Badge>
                        </div>
                        <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                            پیکربندی اتصال و ارتباط با ترازوی فروشگاه
                        </p>
                    </div>
                </div>
                <Button
                    onClick={() => void onSave()}
                    disabled={isSaving}
                    size="lg"
                    className="w-full rounded-xl sm:w-auto"
                >
                    {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                    {isSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
                </Button>
            </div>
        </header>
    )
}
