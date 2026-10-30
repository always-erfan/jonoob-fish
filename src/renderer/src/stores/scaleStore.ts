import { create } from 'zustand'
import type { ScaleStatus } from 'src/shared/types'

interface ScaleState {
    isConnected: boolean
    weight: number
    isStable: boolean
    error: string | null

    setScaleStatus: (status: ScaleStatus) => void
    setWeight: (weight: number, isStable: boolean) => void
}

export const useScaleStore = create<ScaleState>((set) => ({
    isConnected: false,
    weight: 0,
    isStable: false,
    error: null,

    setScaleStatus: (status) => {
        set({
            isConnected: status.connected,
            error: status.error,
        })
    },

    setWeight: (weight, isStable) => {
        set({ weight, isStable })
    },
}))