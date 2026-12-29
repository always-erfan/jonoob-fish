import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/libs/utils'

interface SettingsFieldProps {
    label: string
    htmlFor?: string
    hint?: string
    icon?: LucideIcon
    children: ReactNode
    className?: string
}

export function SettingsField({
    label,
    htmlFor,
    hint,
    icon: Icon,
    children,
    className,
}: SettingsFieldProps) {
    return (
        <div className={cn('space-y-2', className)}>
            <div className="flex items-center justify-between gap-2">
                <label
                    htmlFor={htmlFor}
                    className="flex items-center gap-1.5 text-[12px] font-medium text-foreground"
                >
                    {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
                    {label}
                </label>
                {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
            </div>
            {children}
        </div>
    )
}
