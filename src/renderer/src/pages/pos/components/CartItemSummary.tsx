import { Badge } from '@/components/ui/badge'
import { formatPrice } from '@/libs/format'

interface CartItemSummaryProps {
    baseTotal: number
    cartTotal: number
    discount: number
}

export function CartItemSummary({ baseTotal, cartTotal, discount }: CartItemSummaryProps) {
    const hasDiscount = discount > 0
    return (
        <div className="flex items-center justify-between border-t pt-2">
            <div className="space-y-0.5">
                {hasDiscount && <div className="text-xs text-muted-foreground line-through">{formatPrice(baseTotal)}</div>}
                <div className="text-sm font-bold tabular-nums text-primary">{formatPrice(cartTotal)}</div>
            </div>
            {hasDiscount && <Badge variant="destructive" className="text-xs">{Math.round((discount / baseTotal) * 100)}% تخفیف</Badge>}
        </div>
    )
}
