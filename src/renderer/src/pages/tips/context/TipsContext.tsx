import { createContext, useContext, type ReactNode } from 'react'
import { useTipsData } from '../hooks/useTipsData'

type TipsContextValue = ReturnType<typeof useTipsData>

const TipsContext = createContext<TipsContextValue | null>(null)

export function TipsProvider({ children }: { children: ReactNode }) {
    const value = useTipsData()
    return <TipsContext.Provider value={value}>{children}</TipsContext.Provider>
}

export function useTips(): TipsContextValue {
    const context = useContext(TipsContext)
    if (!context) {
        throw new Error('useTips must be used within TipsProvider')
    }
    return context
}
