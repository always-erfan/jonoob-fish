import { Button } from '@/components/ui/button'
import { useCartStore } from '@/stores/cartStore'
import type { CartItem } from '@/stores/cartStore'
import { X, Minus, Plus } from 'lucide-react'

interface CartItemProps {
    item: CartItem
}

export function CartItem({ item }: CartItemProps) {
    const { updateQuantity, removeItem } = useCartStore()

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const handleIncrement = () => {
        const increment = item.unit === 'kg' || item.unit === 'gram' ? 0.1 : 1
        updateQuantity(item.id!, item.cartQuantity + increment)
    }

    const handleDecrement = () => {
        const decrement = item.unit === 'kg' || item.unit === 'gram' ? 0.1 : 1
        const newQuantity = Math.max(0, item.cartQuantity - decrement)
        updateQuantity(item.id!, newQuantity)
    }

    return (
        <div className="flex items-center gap-2 p-2 rounded-lg border bg-card">
            <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium truncate">{item.name}</h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>
                        {item.cartQuantity} {item.unit === 'kg' ? 'کیلو' : item.unit === 'gram' ? 'گرم' : 'عدد'}
                    </span>
                    <span>×</span>
                    <span>{formatPrice(item.sale_price)}</span>
                </div>
            </div>
            <div className="text-sm font-bold text-primary">
                {formatPrice(item.cartTotal)}
            </div>
            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="icon"
                    className="h-6 w-6"
                    onClick={handleDecrement}
                >
                    <Minus className="h-3 w-3" />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    className="h-6 w-6"
                    onClick={handleIncrement}
                >
                    <Plus className="h-3 w-3" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive"
                    onClick={() => removeItem(item.id!)}
                >
                    <X className="h-3 w-3" />
                </Button>
            </div>
        </div>
    )
}