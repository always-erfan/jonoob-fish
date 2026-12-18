import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type QuickPaymentMethod = 'cash' | 'card'

interface QuickPaymentState {
    method: QuickPaymentMethod
    bankCardId: number | null
    setMethod: (method: QuickPaymentMethod) => void
    setBankCardId: (bankCardId: number | null) => void
}

export const useQuickPaymentStore = create<QuickPaymentState>()(
    persist(
        (set) => ({
            method: 'card',
            bankCardId: null,
            setMethod: (method) => set({ method }),
            setBankCardId: (bankCardId) => set({ bankCardId })
        }),
        { name: 'pos-quick-payment' }
    )
)