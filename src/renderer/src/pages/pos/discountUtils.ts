import type { CartItem } from '@/stores/cartStore'

export type DiscountType = 'percent' | 'amount' | 'final'

export function calculateDiscount(baseTotal: number, type: DiscountType, rawValue: string): number {
    const numValue = parseFloat(rawValue) || 0
    switch (type) {
        case 'percent':
            return Math.min(baseTotal * (numValue / 100), baseTotal)
        case 'amount':
            return Math.min(numValue, baseTotal)
        case 'final':
            return Math.max(0, baseTotal - numValue)
        default:
            return 0
    }
}

export const getCartBaseTotal = (item: CartItem) => item.sale_price * item.cartQuantity
