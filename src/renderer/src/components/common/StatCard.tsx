import type { ReactNode } from 'react'

interface StatCardProps {
    label: string
    value: ReactNode
    icon?: ReactNode
    hint?: string
    tone?: string
}

export function StatCard({ label, value, icon, hint, tone = 'bg-primary/10 text-primary' }: StatCardProps) {
    return (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <div className="mt-1 truncate text-xl font-bold">{value}</div>
                    {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
                </div>
                {icon && (
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                        {icon}
                    </div>
                )}
            </div>
        </div>
    )
}
