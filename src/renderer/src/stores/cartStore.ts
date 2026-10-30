import { Product } from 'src/shared/types'
import { create } from 'zustand'

export interface CartItem extends Product {
    cartQuantity: number
    cartTotal: number
    discount: number
}

interface CartState {
    items: CartItem[]
    totalAmount: number
    subtotalAmount: number
    totalDiscount: number

    addItem: (product: Product, quantity: number) => void
    removeItem: (productId: number) => void
    updateQuantity: (productId: number, quantity: number) => void
    updateDiscount: (productId: number, discount: number) => void
    clearCart: () => void
}

export const useCartStore = create<CartState>((set, get) => ({
    items: [],
    totalAmount: 0,
    subtotalAmount: 0,
    totalDiscount: 0,

    addItem: (product, quantity) => {
        const currentItems = get().items
        const existingItem = currentItems.find(item => item.id === product.id)

        if (existingItem) {
            get().updateQuantity(product.id!, existingItem.cartQuantity + quantity)
        } else {
            const newItem: CartItem = {
                ...product,
                cartQuantity: quantity,
                cartTotal: product.sale_price * quantity,
                discount: 0
            }
            set({
                items: [...currentItems, newItem],
                subtotalAmount: get().subtotalAmount + newItem.cartTotal,
                totalAmount: get().totalAmount + newItem.cartTotal,
                totalDiscount: get().totalDiscount
            })
        }
    },

    removeItem: (productId) => {
        const currentItems = get().items
        const itemToRemove = currentItems.find(item => item.id === productId)

        if (itemToRemove) {
            set({
                items: currentItems.filter(item => item.id !== productId),
                subtotalAmount: get().subtotalAmount - (itemToRemove.sale_price * itemToRemove.cartQuantity),
                totalAmount: get().totalAmount - itemToRemove.cartTotal,
                totalDiscount: get().totalDiscount - itemToRemove.discount
            })
        }
    },

    updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
            get().removeItem(productId)
            return
        }

        const currentItems = get().items
        const updatedItems = currentItems.map(item => {
            if (item.id === productId) {
                const baseTotal = item.sale_price * quantity
                const discountedTotal = baseTotal - item.discount
                return {
                    ...item,
                    cartQuantity: quantity,
                    cartTotal: Math.max(0, discountedTotal)
                }
            }
            return item
        })

        const newSubtotal = updatedItems.reduce((sum, item) => sum + (item.sale_price * item.cartQuantity), 0)
        const newTotalDiscount = updatedItems.reduce((sum, item) => sum + item.discount, 0)
        const newTotal = updatedItems.reduce((sum, item) => sum + item.cartTotal, 0)

        set({
            items: updatedItems,
            subtotalAmount: newSubtotal,
            totalDiscount: newTotalDiscount,
            totalAmount: newTotal
        })
    },

    updateDiscount: (productId, discount) => {
        const currentItems = get().items
        const updatedItems = currentItems.map(item => {
            if (item.id === productId) {
                const baseTotal = item.sale_price * item.cartQuantity
                const validDiscount = Math.min(Math.max(0, discount), baseTotal)
                return {
                    ...item,
                    discount: validDiscount,
                    cartTotal: baseTotal - validDiscount
                }
            }
            return item
        })

        const newSubtotal = updatedItems.reduce((sum, item) => sum + (item.sale_price * item.cartQuantity), 0)
        const newTotalDiscount = updatedItems.reduce((sum, item) => sum + item.discount, 0)
        const newTotal = updatedItems.reduce((sum, item) => sum + item.cartTotal, 0)

        set({
            items: updatedItems,
            subtotalAmount: newSubtotal,
            totalDiscount: newTotalDiscount,
            totalAmount: newTotal
        })
    },

    clearCart: () => {
        set({ items: [], totalAmount: 0, subtotalAmount: 0, totalDiscount: 0 })
    }
}))