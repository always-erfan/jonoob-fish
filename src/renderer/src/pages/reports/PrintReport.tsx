import type { ShiftReport } from 'src/shared/types'
import { createPrintReportModel } from './utils/printReport'
import { PRINT_REPORT_STYLES } from './utils/printReportStyles'
import { PrintHeader } from './components/PrintHeader'
import { PrintReportTable } from './components/PrintReportTable'

export function PrintReport({
    report,
    printerName
}: {
    report: ShiftReport
    printerName?: string
}) {
    const model = createPrintReportModel(report)
    return (
        <div className="report-daily hidden print:block" dir="rtl">
            <style>{PRINT_REPORT_STYLES}</style>
            <div className="rd-sheet">
                <PrintHeader
                    weekday={model.weekday}
                    jalaliDate={model.jalaliDate}
                    isMorning={model.isMorning}
                    shiftTitle={model.shiftTitle}
                    printerName={printerName}
                    userName={report.user_name}
                />
                <PrintReportTable model={model} />
            </div>
        </div>
    )
}
