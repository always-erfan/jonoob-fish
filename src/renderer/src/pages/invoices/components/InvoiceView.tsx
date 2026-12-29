import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { InvoiceDetail } from 'src/shared/types'
import { InvoiceItemsTable } from './InvoiceItemsTable'
import { InvoicePaymentsTable } from './InvoicePaymentsTable'
import { InvoiceSummaryCards } from './InvoiceSummaryCards'

export function InvoiceView({ detail }: { detail: InvoiceDetail }) {
    return (
        <>
            <InvoiceSummaryCards detail={detail} />
            {detail.invoice.notes && (
                <Card>
                    <CardHeader className="pb-3"><CardTitle className="text-base">توضیحات</CardTitle></CardHeader>
                    <CardContent><p className="text-sm">{detail.invoice.notes}</p></CardContent>
                </Card>
            )}
            <InvoiceItemsTable detail={detail} />
            <InvoicePaymentsTable detail={detail} />
        </>
    )
}
