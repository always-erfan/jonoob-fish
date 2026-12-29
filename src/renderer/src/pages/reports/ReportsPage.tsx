// src/renderer/src/pages/reports/ReportsPage.tsx
import { PageHeader } from '@/components/common/PageHeader'
import { useShiftReport } from './hooks/useShiftReport'
import { PrintReport } from './PrintReport'
import { ReportsToolbar } from './components/ReportsToolbar'
import { ShiftSelectorCard } from './components/ShiftSelectorCard'
import { ReportLoadingCard } from './components/ReportLoadingCard'
import { ReportEmptyCard } from './components/ReportEmptyCard'
import { ScaleCalculationCard } from './components/ScaleCalculationCard'
import { AdditionsCard } from './components/AdditionsCard'
import { CashReconciliationCard } from './components/CashReconciliationCard'

export default function ReportsPage() {
    const {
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
    } = useShiftReport()

    return (
        <div className="space-y-6">
            <div className="print:hidden space-y-6">
                <PageHeader
                    title="گزارش پایان شیفت"
                    description="مشاهده و چاپ گزارش‌های شیفت"
                    actions={
                        report ? (
                            <ReportsToolbar
                                printerName={printerName}
                                isExportingPdf={isExportingPdf}
                                onPrinterNameChange={handlePrinterNameChange}
                                onExportPdf={handleExportPdf}
                                onPrint={handlePrint}
                            />
                        ) : undefined
                    }
                />
                <ShiftSelectorCard
                    shifts={shifts}
                    selectedShiftId={selectedShiftId}
                    onSelectShift={setSelectedShiftId}
                />
                {isLoading ? (
                    <ReportLoadingCard />
                ) : report ? (
                    <div className="space-y-6">
                        <ScaleCalculationCard
                            report={report}
                            scaleAmount={scaleAmount}
                            parsedScaleAmount={parsedScaleAmount}
                            canRecalculate={canRecalculate}
                            onScaleAmountChange={setScaleAmount}
                            onRecalculate={handleRecalculate}
                            onResetScaleAmount={handleResetScaleAmount}
                        />
                        <AdditionsCard report={report} />
                        <CashReconciliationCard
                            report={report}
                            actualCash={actualCash}
                            canRecalculate={canRecalculate}
                            onActualCashChange={setActualCash}
                            onRecalculate={handleRecalculate}
                        />
                    </div>
                ) : (
                    <ReportEmptyCard />
                )}
            </div>
            {report && !isLoading && <PrintReport report={report} printerName={printerName} />}
        </div>
    )
}
