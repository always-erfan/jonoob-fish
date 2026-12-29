import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { toast } from 'sonner'
import { useCartStore, type CartItem as CartItemType } from '@/stores/cartStore'
import { useScaleStore } from '@/stores/scaleStore'
import { gramsToQuantity, isWeightUnit, quantityToGrams } from '@/utils/weight'

const WEIGHT_STEP_GRAMS = 10

export function useCartItem(item: CartItemType) {
    const { updateQuantity, removeItem, updateDiscount } = useCartStore()
    const [showDiscountModal, setShowDiscountModal] = useState(false)
    const weighted = isWeightUnit(item.unit)
    const toInput = () =>
        weighted
            ? Math.round(quantityToGrams(item.cartQuantity, item.unit)).toString()
            : item.cartQuantity.toString()
    const [quantityInput, setQuantityInput] = useState(toInput)

    useEffect(() => {
        setQuantityInput(toInput())
    }, [item.cartQuantity, item.unit, weighted])

    const handleStep = (delta: number) => {
        if (weighted) {
            const nextGrams = Math.max(0, Math.round(quantityToGrams(item.cartQuantity, item.unit)) + delta)
            updateQuantity(item.id!, gramsToQuantity(nextGrams, item.unit))
            setQuantityInput(nextGrams.toString())
            return
        }
        updateQuantity(item.id!, item.cartQuantity + delta)
        setQuantityInput((item.cartQuantity + delta).toString())
    }

    const handleQuantityBlur = () => {
        const inputValue = parseFloat(quantityInput)
        if (!Number.isNaN(inputValue) && inputValue > 0) {
            updateQuantity(item.id!, weighted ? gramsToQuantity(inputValue, item.unit) : inputValue)
        } else {
            setQuantityInput(toInput())
        }
    }

    const handleSyncWeight = () => {
        const { weight: scaleWeight, isConnected } = useScaleStore.getState()
        if (!isConnected) { toast.error('ترازو متصل نیست'); return }
        if (scaleWeight <= 0) { toast.error('وزن معتبر نیست'); return }
        const grams = Math.round(scaleWeight)
        updateQuantity(item.id!, gramsToQuantity(grams, item.unit))
        setQuantityInput(grams.toString())
    }

    return {
        updateDiscount, removeItem, showDiscountModal, setShowDiscountModal, weighted,
        quantityInput, setQuantityInput, handleStep, handleQuantityBlur, handleSyncWeight,
        handleIncrement: () => handleStep(weighted ? WEIGHT_STEP_GRAMS : 1),
        handleDecrement: () => handleStep(weighted ? -WEIGHT_STEP_GRAMS : -1),
        handleQuantityKeyDown: (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') handleQuantityBlur() },
        handleQuantityChange: (e: ChangeEvent<HTMLInputElement>) => setQuantityInput(e.target.value)
    }
}
