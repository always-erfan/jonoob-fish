import { useCallback, useEffect, useState } from 'react'
import { useShiftStore } from '@/stores/shiftStore'
import { tipService } from '@/services/tip.service'
import { logger } from '@/utils/logger'
import type { TipOverview } from 'src/shared/types'

export function useTipsData() {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [overview, setOverview] = useState<TipOverview | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const currentShiftId = currentShift?.id

    const loadOverview = useCallback(async () => {
        setIsLoading(true)
        try {
            const data = await tipService.getOverview(currentShiftId)
            if (data) setOverview(data)
        } catch (error) {
            logger.error('Failed to load tips overview', error)
        } finally {
            setIsLoading(false)
        }
    }, [currentShiftId])

    useEffect(() => {
        loadCurrentShift()
    }, [loadCurrentShift])

    useEffect(() => {
        loadOverview()
    }, [loadOverview])

    return { currentShift, overview, isLoading, loadOverview }
}
