import { useEffect, useState } from 'react'
import { reportService } from '@/services/report.service'
import { logger } from '@/utils/logger'
import type { Shift, ShiftReport } from 'src/shared/types'

export function useCloseShiftReport(shift: Shift) {
    const [report, setReport] = useState<ShiftReport | null>(null)
    const [expectedCash, setExpectedCash] = useState<number>(0)
    const [cashReceived, setCashReceived] = useState<number>(0)
    const [cashExpenses, setCashExpenses] = useState<number>(0)

    useEffect(() => {
        const calculateExpectedCash = async () => {
            try {
                const reportData = await reportService.generateShiftReport({
                    shift_id: shift.id!,
                })
                if (!reportData) return

                setReport(reportData)
                setCashReceived(reportData.cash_reconciliation.cash_received)
                setCashExpenses(reportData.cash_reconciliation.cash_expenses)
                setExpectedCash(reportData.cash_reconciliation.expected_cash)
            } catch (error) {
                logger.error('Failed to calculate expected cash', error)
            }
        }

        calculateExpectedCash()
    }, [shift])

    return { report, expectedCash, cashReceived, cashExpenses }
}
