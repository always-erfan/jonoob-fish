import { Banknote, CreditCard } from 'lucide-react'
import { cn } from '@/libs/utils'
import type { QuickPaymentMethod } from '@/stores/quickPaymentStore'

interface QuickMethodToggleProps {
    method: QuickPaymentMethod
    onChange: (method: QuickPaymentMethod) => void
}

export function QuickMethodToggle({ method, onChange }: QuickMethodToggleProps) {
    const buttonClass = (active: boolean) =>
        cn(
            'flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium transition-colors',
            active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
        )

    return (
        <div className="flex rounded-lg border border-border bg-secondary/50 p-0.5">
            <button type="button" onClick={() => onChange('cash')} className={buttonClass(method === 'cash')}>
                <Banknote className="h-3.5 w-3.5" />
                نقدی
            </button>
            <button type="button" onClick={() => onChange('card')} className={buttonClass(method === 'card')}>
                <CreditCard className="h-3.5 w-3.5" />
                کارت بانکی
            </button>
        </div>
    )
}
