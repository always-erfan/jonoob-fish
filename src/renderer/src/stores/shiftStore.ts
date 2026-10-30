import { create } from 'zustand'
import type { Shift } from 'src/shared/types'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'

interface ShiftState {
    currentShift: Shift | null
    isLoading: boolean

    loadCurrentShift: () => Promise<void>
    openShift: (type: 'morning' | 'evening', openingCash: number) => Promise<boolean>
    closeShift: (closingCash: number, expectedCash: number) => Promise<boolean>
    clearShift: () => void
}

export const useShiftStore = create<ShiftState>((set, get) => ({
    currentShift: null,
    isLoading: false,

    loadCurrentShift: async () => {
        set({ isLoading: true })
        try {
            const shift = await shiftService.getOpenShift()
            set({ currentShift: shift, isLoading: false })
        } catch (error) {
            logger.error('Failed to load current shift', error)
            set({ currentShift: null, isLoading: false })
        }
    },

    openShift: async (type, openingCash) => {
        set({ isLoading: true })
        try {
            // TODO: Replace with actual user ID from auth store
            const success = await shiftService.open({
                user_id: 1,
                type,
                opening_cash: openingCash,
            })

            if (success) {
                await get().loadCurrentShift()
            }

            set({ isLoading: false })
            return success
        } catch (error) {
            logger.error('Failed to open shift', error)
            set({ isLoading: false })
            return false
        }
    },

    closeShift: async (closingCash, expectedCash) => {
        const { currentShift } = get()
        if (!currentShift) return false

        set({ isLoading: true })
        try {
            const success = await shiftService.close(currentShift.id!, {
                closing_cash: closingCash,
                expected_cash: expectedCash,
            })

            if (success) {
                set({ currentShift: null })
            }

            set({ isLoading: false })
            return success
        } catch (error) {
            logger.error('Failed to close shift', error)
            set({ isLoading: false })
            return false
        }
    },

    clearShift: () => {
        set({ currentShift: null })
    },
}))