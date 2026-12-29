import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/libs/utils'

export { SettingsField } from './components/SettingsField'
export { settingsInputClass } from './settingsStyles'

interface SettingsSectionProps {
    icon: LucideIcon
    title: string
    description?: string
    action?: ReactNode
    children: ReactNode
    className?: string
    bodyClassName?: string
}

export function SettingsSection({
    icon: Icon,
    title,
    description,
    action,
    children,
    className,
    bodyClassName,
}: SettingsSectionProps) {
    return (
        <section
            className={cn(
                'overflow-hidden rounded-2xl border border-border bg-card shadow-sm',
                className
            )}
        >
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 bg-secondary/40 px-4 py-3.5 md:px-5">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-card text-primary shadow-sm">
                        <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold leading-6">{title}</h2>
                        {description && (
                            <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                </div>
                {action}
            </header>
            <div className={cn('px-4 py-4 md:px-5 md:py-5', bodyClassName)}>{children}</div>
        </section>
    )
}
