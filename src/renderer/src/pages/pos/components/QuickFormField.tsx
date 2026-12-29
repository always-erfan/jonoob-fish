import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'

interface QuickFormFieldProps {
    id: string
    label: string
    className: string
    children: ReactNode
}

export function QuickFormField({ id, label, className, children }: QuickFormFieldProps) {
    return (
        <div className={className}>
            <Label htmlFor={id} className="text-[10px] text-muted-foreground">
                {label}
            </Label>
            {children}
        </div>
    )
}
