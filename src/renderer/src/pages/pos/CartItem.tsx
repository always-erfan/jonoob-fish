import { Button } from '@/components/ui/button'
import { useCartStore, type CartItem as CartItemType } from '@/stores/cartStore'
import { formatPrice } from '@/libs/format'
import { X } from 'lucide-react'
import { useCartItem } from './hooks/useCartItem'
import { DiscountModal } from './DiscountModal'
import { CartItemQuantityControls } from './components/CartItemQuantityControls'
import { CartItemSummary } from './components/CartItemSummary'

interface CartItemProps {
    item: CartItemType
}

export function CartItem({ item }: CartItemProps) {
    const h = useCartItem(item)
    const removeItem = useCartStore((state) => state.removeItem)
    const baseTotal = item.sale_price * item.cartQuantity
    const unitLabel = item.unit === 'kg' ? 'کیلو' : item.unit === 'gram' ? 'گرم' : 'عدد'
    return (
        <>
            <div className="space-y-2 rounded-xl border border-border bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-medium">{item.name}</h4>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{formatPrice(item.sale_price)} / {unitLabel}</span>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => removeItem(item.id!)}>
                        <X className="h-3 w-3" />
                    </Button>
                </div>
                <CartItemQuantityControls
                    item={item}
                    weighted={h.weighted}
                    quantityInput={h.quantityInput}
                    hasDiscount={item.discount > 0}
                    onQuantityChange={h.handleQuantityChange}
                    onQuantityBlur={h.handleQuantityBlur}
                    onQuantityKeyDown={h.handleQuantityKeyDown}
                    onIncrement={h.handleIncrement}
                    onDecrement={h.handleDecrement}
                    onSyncWeight={h.handleSyncWeight}
                    onOpenDiscount={() => h.setShowDiscountModal(true)}
                />
                <CartItemSummary baseTotal={baseTotal} cartTotal={item.cartTotal} discount={item.discount} />
            </div>
            {h.showDiscountModal && (
                <DiscountModal isOpen={h.showDiscountModal} onClose={() => h.setShowDiscountModal(false)} onApply={(discount) => h.updateDiscount(item.id!, discount)} item={item} />
            )}
        </>
    )
}
