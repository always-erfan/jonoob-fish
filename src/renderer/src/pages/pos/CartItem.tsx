import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useCartStore } from '@/stores/cartStore'
import { useScaleStore } from '@/stores/scaleStore'
import { DiscountModal } from './DiscountModal'
import type { CartItem } from '@/stores/cartStore'
import { gramsToQuantity, isWeightUnit, quantityToGrams } from '@/utils/weight'
import { X, Minus, Plus, Percent, Scale } from 'lucide-react'
import { toast } from 'sonner'

const WEIGHT_STEP_GRAMS = 10

interface CartItemProps {
    item: CartItem
}

export function CartItem({ item }: CartItemProps) {
    const { updateQuantity, removeItem, updateDiscount } = useCartStore()
    const [showDiscountModal, setShowDiscountModal] = useState(false)
    const weighted = isWeightUnit(item.unit)
    const [quantityInput, setQuantityInput] = useState(() =>
        weighted
            ? Math.round(quantityToGrams(item.cartQuantity, item.unit)).toString()
            : item.cartQuantity.toString()
    )

    useEffect(() => {
        setQuantityInput(
            weighted
                ? Math.round(quantityToGrams(item.cartQuantity, item.unit)).toString()
                : item.cartQuantity.toString()
        )
    }, [item.cartQuantity, item.unit, weighted])

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const handleStep = (delta: number) => {
        if (weighted) {
            const nextGrams = Math.max(
                0,
                Math.round(quantityToGrams(item.cartQuantity, item.unit)) + delta
            )

            updateQuantity(item.id!, gramsToQuantity(nextGrams, item.unit))
            setQuantityInput(nextGrams.toString())
            return
        }

        updateQuantity(item.id!, item.cartQuantity + delta)
        setQuantityInput((item.cartQuantity + delta).toString())
    }

    const handleIncrement = () => {
        handleStep(weighted ? WEIGHT_STEP_GRAMS : 1)
    }

    const handleDecrement = () => {
        handleStep(weighted ? -WEIGHT_STEP_GRAMS : -1)
    }

    const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setQuantityInput(e.target.value)
    }

    const handleQuantityBlur = () => {
        const inputValue = parseFloat(quantityInput)

        if (!isNaN(inputValue) && inputValue > 0) {
            updateQuantity(
                item.id!,
                weighted ? gramsToQuantity(inputValue, item.unit) : inputValue
            )
        } else {
            setQuantityInput(
                weighted
                    ? Math.round(quantityToGrams(item.cartQuantity, item.unit)).toString()
                    : item.cartQuantity.toString()
            )
        }
    }

    const handleSyncWeight = () => {
        const { weight: scaleWeight, isConnected } = useScaleStore.getState()

        if (!isConnected) {
            toast.error('ترازو متصل نیست')
            return
        }

        if (scaleWeight <= 0) {
            toast.error('وزن معتبر نیست')
            return
        }

        const grams = Math.round(scaleWeight)

        updateQuantity(item.id!, gramsToQuantity(grams, item.unit))
        setQuantityInput(grams.toString())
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
                            step="1"
                            min="1"
                        />
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handleIncrement}
                        >
                            <Plus className="h-3 w-3" />
                        </Button>
                        {weighted && (
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={handleSyncWeight}
                                title="به‌روزرسانی وزن از ترازو"
                                aria-label="به‌روزرسانی وزن از ترازو"
                            >
                                <Scale className="h-3 w-3" />
                            </Button>
                        )}
                        <span className="text-xs text-muted-foreground">
                            {weighted ? 'گرم' : 'عدد'}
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