import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useCartStore } from '@/stores/cartStore'
import { DiscountModal } from './DiscountModal'
import type { CartItem } from '@/stores/cartStore'
import { X, Minus, Plus, Percent } from 'lucide-react'

interface CartItemProps {
    item: CartItem
}

export function CartItem({ item }: CartItemProps) {
    const { updateQuantity, removeItem, updateDiscount } = useCartStore()
    const [showDiscountModal, setShowDiscountModal] = useState(false)
    const [quantityInput, setQuantityInput] = useState(item.cartQuantity.toString())

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const handleIncrement = () => {
        const increment = item.unit === 'kg' || item.unit === 'gram' ? 0.1 : 1
        updateQuantity(item.id!, item.cartQuantity + increment)
        setQuantityInput((item.cartQuantity + increment).toString())
    }

    const handleDecrement = () => {
        const decrement = item.unit === 'kg' || item.unit === 'gram' ? 0.1 : 1
        const newQuantity = Math.max(0, item.cartQuantity - decrement)
        updateQuantity(item.id!, newQuantity)
        setQuantityInput(newQuantity.toString())
    }

    const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setQuantityInput(e.target.value)
    }

    const handleQuantityBlur = () => {
        const newQuantity = parseFloat(quantityInput)
        if (!isNaN(newQuantity) && newQuantity > 0) {
            updateQuantity(item.id!, newQuantity)
        } else {
            setQuantityInput(item.cartQuantity.toString())
        }
    }

    const handleQuantityKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleQuantityBlur()
        }
    }

    const handleDiscountApply = (discount: number) => {
        updateDiscount(item.id!, discount)
    }

    const baseTotal = item.sale_price * item.cartQuantity
    const hasDiscount = item.discount > 0

    return (
        <>
            <div className="space-y-2 rounded-xl border border-border bg-white p-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium truncate">{item.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <span>{formatPrice(item.sale_price)} / {item.unit === 'kg' ? 'کیلو' : item.unit === 'gram' ? 'گرم' : 'عدد'}</span>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => removeItem(item.id!)}
                    >
                        <X className="h-3 w-3" />
                    </Button>
                </div>

                {/* Quantity & Discount Controls */}
                <div className="flex items-center gap-2">
                    {/* Quantity Input */}
                    <div className="flex items-center gap-1 flex-1">
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handleDecrement}
                        >
                            <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                            type="number"
                            value={quantityInput}
                            onChange={handleQuantityChange}
                            onBlur={handleQuantityBlur}
                            onKeyDown={handleQuantityKeyDown}
                            className="h-8 w-[4.5rem] rounded-lg text-center text-xs tabular-nums"
                            step={item.unit === 'kg' || item.unit === 'gram' ? '0.1' : '1'}
                        />
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handleIncrement}
                        >
                            <Plus className="h-3 w-3" />
                        </Button>
                        <span className="text-xs text-muted-foreground">
                            {item.unit === 'kg' ? 'کیلو' : item.unit === 'gram' ? 'گرم' : 'عدد'}
                        </span>
                    </div>

                    {/* Discount Button */}
                    <Button
                        variant={hasDiscount ? "default" : "outline"}
                        size="sm"
                        className="h-8 rounded-lg px-2.5 text-[11px]"
                        onClick={() => setShowDiscountModal(true)}
                    >
                        <Percent className="h-3 w-3 ml-1" />
                        {hasDiscount ? formatPrice(item.discount) : 'تخفیف'}
                    </Button>
                </div>

                {/* Total & Discount Info */}
                <div className="flex items-center justify-between pt-2 border-t">
                    <div className="space-y-0.5">
                        {hasDiscount && (
                            <div className="text-xs text-muted-foreground line-through">
                                {formatPrice(baseTotal)}
                            </div>
                        )}
                        <div className="text-sm font-bold text-primary tabular-nums">
                            {formatPrice(item.cartTotal)}
                        </div>
                    </div>
                    {hasDiscount && (
                        <Badge variant="destructive" className="text-xs">
                            {Math.round((item.discount / baseTotal) * 100)}% تخفیف
                        </Badge>
                    )}
                </div>
            </div>

            {/* Discount Modal */}
            {showDiscountModal && (
                <DiscountModal
                    isOpen={showDiscountModal}
                    onClose={() => setShowDiscountModal(false)}
                    onApply={handleDiscountApply}
                    item={item}
                />
            )}
        </>
    )
}