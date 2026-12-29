import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { Shift, ShiftReport, GenerateShiftReportInput } from 'src/shared/types'
import { reportService } from '@/services/report.service'
import { logger } from '@/utils/logger'
import { formatJalali } from '@/libs/jalali'
import { parseNumericInput } from '../utils/reportFormat'

const PRINTER_NAME_STORAGE_KEY = 'shift-report-printer-name'

const readStoredPrinterName = () => {
    try {
        return localStorage.getItem(PRINTER_NAME_STORAGE_KEY) ?? ''
    } catch {
        return ''
    }
}

export function useShiftReport() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [selectedShiftId, setSelectedShiftId] = useState<string>('')
    const [report, setReport] = useState<ShiftReport | null>(null)
    const [scaleAmount, setScaleAmount] = useState<string>('')
    const [actualCash, setActualCash] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [isExportingPdf, setIsExportingPdf] = useState(false)
    const [printerName, setPrinterName] = useState(readStoredPrinterName)

    const handlePrinterNameChange = (value: string) => {
        setPrinterName(value)
        try {
            localStorage.setItem(PRINTER_NAME_STORAGE_KEY, value)
        } catch {
            // ignore storage errors
        }
    }

    const loadShifts = useCallback(async () => {
        try {
            const result = await window.api.shifts.getAll()
            if (result.success && result.data) {
                setShifts(result.data)
            }
        } catch (error) {
            logger.error('Failed to load shifts', error)
        }
    }, [])

    const loadReport = useCallback(async (shiftId: number) => {
        setIsLoading(true)
        try {
            const reportData = await reportService.generateShiftReport({ shift_id: shiftId })
            setReport(reportData)
            if (reportData) {
                setScaleAmount(reportData.scale_breakdown.computed_scale_amount.toString())
                setActualCash(
                    reportData.cash_reconciliation.actual_cash !== null
                        ? reportData.cash_reconciliation.actual_cash.toString()
                        : ''
                )
            } else {
                setScaleAmount('')
                setActualCash('')
            }
        } catch (error) {
            logger.error('Failed to load shift report', error)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        void loadShifts()
    }, [loadShifts])

    useEffect(() => {
        if (selectedShiftId) {
            void loadReport(Number(selectedShiftId))
        }
    }, [selectedShiftId, loadReport])

    const handleRecalculate = useCallback(
        async (overrides?: { total_scale_amount?: number; actual_cash?: number }) => {
            if (!selectedShiftId) return

            const scaleTotal = overrides?.total_scale_amount ?? parseNumericInput(scaleAmount)
            const parsedActualCash =
                actualCash.trim() === '' ? null : parseNumericInput(actualCash)
            const actualCashValue = overrides?.actual_cash ?? parsedActualCash

            if (scaleTotal === null || scaleTotal < 0) return
            if (actualCash.trim() !== '' && actualCashValue === null) return

            const payload: GenerateShiftReportInput = {
                shift_id: Number(selectedShiftId),
                total_scale_amount: scaleTotal
            }
            if (actualCashValue !== null) {
                payload.actual_cash = actualCashValue
            }

            setIsLoading(true)
            try {
                const reportData = await reportService.generateShiftReport(payload)
                if (reportData) {
                    setReport(reportData)
                }
            } catch (error) {
                logger.error('Failed to recalculate report', error)
            } finally {
                setIsLoading(false)
            }
        },
        [selectedShiftId, scaleAmount, actualCash]
    )

    const handleResetScaleAmount = useCallback(async () => {
        if (!report) return
        const computed = report.scale_breakdown.computed_scale_amount
        setScaleAmount(computed.toString())
        await handleRecalculate({ total_scale_amount: computed })
    }, [report, handleRecalculate])

    const parsedScaleAmount = parseNumericInput(scaleAmount)
    const canRecalculate =
        Boolean(selectedShiftId) &&
        !isLoading &&
        parsedScaleAmount !== null &&
        parsedScaleAmount >= 0 &&
        (actualCash.trim() === '' || parseNumericInput(actualCash) !== null)

    const handlePrint = () => {
        window.print()
    }

    const handleExportPdf = useCallback(async () => {
        if (!report || isExportingPdf) return
        setIsExportingPdf(true)
        try {
            const date = formatJalali(report.start_time).replace(/\//g, '-')
            const filepath = await reportService.exportShiftReportPdf(
                `گزارش-روزانه-صندوق-${date}.pdf`
            )
            if (filepath) {
                toast.success('خروجی PDF با موفقیت ذخیره شد')
            }
        } finally {
            setIsExportingPdf(false)
        }
    }, [report, isExportingPdf])

    return {
        shifts,
        selectedShiftId,
        setSelectedShiftId,
        report,
        scaleAmount,
        setScaleAmount,
        actualCash,
        setActualCash,
        isLoading,
        isExportingPdf,
        printerName,
        handlePrinterNameChange,
        handleRecalculate,
        handleResetScaleAmount,
        parsedScaleAmount,
        canRecalculate,
        handlePrint,
        handleExportPdf
    }
}
