import type { ReactNode } from 'react'

interface SummaryRowProps {
    label: ReactNode
    value: ReactNode
    className?: string
    labelClassName?: string
    valueClassName?: string
}

export function SummaryRow({ label, value, className = '', labelClassName, valueClassName }: SummaryRowProps) {
    return (
        <div className={`flex justify-between ${className}`}>
            <span className={labelClassName ?? 'text-muted-foreground'}>{label}</span>
            <span className={valueClassName}>{value}</span>
        </div>
    )
}
