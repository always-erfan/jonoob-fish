import { useState, useCallback } from 'react'
import { useShiftStore } from '@/stores/shiftStore'
import { logger } from '@/utils/logger'

export function useShift() {
    const { currentShift, isLoading, loadCurrentShift, openShift, closeShift } = useShiftStore()
    const [isOpening, setIsOpening] = useState(false)
    const [isClosing, setIsClosing] = useState(false)

    const handleOpenShift = useCallback(
        async (type: 'morning' | 'evening', openingCash: number) => {
            setIsOpening(true)
            try {
                const success = await openShift(type, openingCash)
                return success
            } catch (err) {
                logger.error('Failed to open shift in useShift', err)
                return false
            } finally {
                setIsOpening(false)
            }
        },
        [openShift]
    )

    const handleCloseShift = useCallback(
        async (closingCash: number, expectedCash: number) => {
            setIsClosing(true)
            try {
                const success = await closeShift(closingCash, expectedCash)
                return success
            } catch (err) {
                logger.error('Failed to close shift in useShift', err)
                return false
            } finally {
                setIsClosing(false)
            }
        },
        [closeShift]
    )

    const refreshShift = useCallback(async () => {
        await loadCurrentShift()
    }, [loadCurrentShift])

    return {
        currentShift,
        isLoading,
        isOpening,
        isClosing,
        openShift: handleOpenShift,
        closeShift: handleCloseShift,
        refreshShift,
    }
}