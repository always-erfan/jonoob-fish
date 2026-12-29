import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Minus, Percent, Plus, Scale } from 'lucide-react'
import { formatPrice } from '@/libs/format'
import type { CartItem } from '@/stores/cartStore'

interface CartItemQuantityControlsProps {
    item: CartItem
    weighted: boolean
    quantityInput: string
    hasDiscount: boolean
    onQuantityChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    onQuantityBlur: () => void
    onQuantityKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void
    onIncrement: () => void
    onDecrement: () => void
    onSyncWeight: () => void
    onOpenDiscount: () => void
}

export function CartItemQuantityControls(props: CartItemQuantityControlsProps) {
    return (
        <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={props.onDecrement}><Minus className="h-3 w-3" /></Button>
                <Input type="number" value={props.quantityInput} onChange={props.onQuantityChange} onBlur={props.onQuantityBlur} onKeyDown={props.onQuantityKeyDown} className="h-8 w-[4.5rem] rounded-lg text-center text-xs tabular-nums" step="1" min="1" />
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={props.onIncrement}><Plus className="h-3 w-3" /></Button>
                {props.weighted && (
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={props.onSyncWeight} title="به‌روزرسانی وزن از ترازو" aria-label="به‌روزرسانی وزن از ترازو">
                        <Scale className="h-3 w-3" />
                    </Button>
                )}
                <span className="text-xs text-muted-foreground">{props.weighted ? 'گرم' : 'عدد'}</span>
            </div>
            <Button variant={props.hasDiscount ? 'default' : 'outline'} size="sm" className="h-8 rounded-lg px-2.5 text-[11px]" onClick={props.onOpenDiscount}>
                <Percent className="ml-1 h-3 w-3" />
                {props.hasDiscount ? formatPrice(props.item.discount) : 'تخفیف'}
            </Button>
        </div>
    )
}
