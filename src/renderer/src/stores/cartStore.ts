import { Product } from 'src/shared/types'
import { create } from 'zustand'

export interface CartItem extends Product {
    cartQuantity: number
    cartTotal: number
}

interface CartState {
    items: CartItem[]
    totalAmount: number

    addItem: (product: Product, quantity: number) => void
    removeItem: (productId: number) => void
    updateQuantity: (productId: number, quantity: number) => void
    clearCart: () => void
}

export const useCartStore = create<CartState>((set, get) => ({
    items: [],
    totalAmount: 0,

    addItem: (product, quantity) => {
        const currentItems = get().items
        const existingItem = currentItems.find(item => item.id === product.id)

        if (existingItem) {
            get().updateQuantity(product.id!, existingItem.cartQuantity + quantity)
        } else {
            const newItem: CartItem = {
                ...product,
                cartQuantity: quantity,
                cartTotal: product.sale_price * quantity
            }
            set({
                items: [...currentItems, newItem],
                totalAmount: get().totalAmount + newItem.cartTotal
            })
        }
    },

    removeItem: (productId) => {
        const currentItems = get().items
        const itemToRemove = currentItems.find(item => item.id === productId)

        if (itemToRemove) {
            set({
                items: currentItems.filter(item => item.id !== productId),
                totalAmount: get().totalAmount - itemToRemove.cartTotal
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
                const newTotal = item.sale_price * quantity
                return { ...item, cartQuantity: quantity, cartTotal: newTotal }
            }
            return item
        })

        const newTotalAmount = updatedItems.reduce((sum, item) => sum + item.cartTotal, 0)
        set({ items: updatedItems, totalAmount: newTotalAmount })
    },

    clearCart: () => {
        set({ items: [], totalAmount: 0 })
    }
}))