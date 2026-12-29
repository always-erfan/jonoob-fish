import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Download, Printer } from 'lucide-react'

interface ReportsToolbarProps {
    printerName: string
    isExportingPdf: boolean
    onPrinterNameChange: (value: string) => void
    onExportPdf: () => void | Promise<void>
    onPrint: () => void
}

export function ReportsToolbar({
    printerName,
    isExportingPdf,
    onPrinterNameChange,
    onExportPdf,
    onPrint
}: ReportsToolbarProps) {
    return (
        <>
            <label
                htmlFor="printer-name"
                className="whitespace-nowrap text-sm text-muted-foreground"
            >
                نام چاپ‌کننده:
            </label>
            <Input
                id="printer-name"
                value={printerName}
                onChange={(e) => onPrinterNameChange(e.target.value)}
                placeholder="نام خود را وارد کنید"
                className="w-44 bg-white"
            />
            <Button
                variant="outline"
                onClick={() => void onExportPdf()}
                disabled={isExportingPdf}
            >
                <Download className="ml-2 h-4 w-4" />
                {isExportingPdf ? 'در حال خروجی...' : 'خروجی PDF'}
            </Button>
            <Button onClick={onPrint}>
                <Printer className="ml-2 h-4 w-4" />
                چاپ گزارش
            </Button>
        </>
    )
}
