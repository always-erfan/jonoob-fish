import { useCallback, useEffect, useState } from 'react'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import type { ShiftDetail } from 'src/shared/types'

export function useShiftDetail(shiftId: number) {
    const [detail, setDetail] = useState<ShiftDetail | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [expandedInvoiceId, setExpandedInvoiceId] = useState<number | null>(null)

    useEffect(() => {
        let cancelled = false

        const loadDetails = async () => {
            setIsLoading(true)
            setError(null)
            setDetail(null)
            setExpandedInvoiceId(null)

            try {
                const data = await shiftService.getDetails(shiftId)
                if (cancelled) return
                if (!data) {
                    setError('امکان دریافت جزئیات شیفت وجود ندارد')
                    return
                }
                setDetail(data)
            } catch (err) {
                logger.error('Failed to load shift details', err)
                if (!cancelled) setError('خطا در دریافت جزئیات شیفت')
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadDetails()
        return () => {
            cancelled = true
        }
    }, [shiftId])

    const toggleInvoice = useCallback((invoiceId: number) => {
        setExpandedInvoiceId((prev) => (prev === invoiceId ? null : invoiceId))
    }, [])

    return {
        detail,
        isLoading,
        error,
        expandedInvoiceId,
        toggleInvoice,
    }
}
