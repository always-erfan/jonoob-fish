import { Fragment } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { ShiftDetailInvoice } from 'src/shared/types'
import { formatDateTime } from '@/libs/format'
import {
    formatPriceOrDash,
    invoiceStatusLabels,
    saleTypeLabels,
} from '../helpers'
import { InvoiceExpandedDetails } from './InvoiceExpandedDetails'

interface InvoiceRowProps {
    invoice: ShiftDetailInvoice
    expanded: boolean
    onToggle: (invoiceId: number) => void
}

function InvoiceRow({ invoice, expanded, onToggle }: InvoiceRowProps) {
    const statusVariant =
        invoice.status === 'voided'
            ? 'destructive'
            : invoice.status === 'completed'
                ? 'default'
                : 'secondary'

    return (
        <Fragment>
            <TableRow>
                <TableCell>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="نمایش جزئیات فاکتور"
                        onClick={() => onToggle(invoice.id!)}
                    >
                        {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                        ) : (
                            <ChevronDown className="h-4 w-4" />
                        )}
                    </Button>
                </TableCell>
                <TableCell className="font-mono">{invoice.invoice_number}</TableCell>
                <TableCell>{invoice.customer_name || '-'}</TableCell>
                <TableCell>
                    <Badge variant={statusVariant}>
                        {invoiceStatusLabels[invoice.status] ?? invoice.status}
                    </Badge>
                </TableCell>
                <TableCell>{saleTypeLabels[invoice.sale_type] ?? invoice.sale_type}</TableCell>
                <TableCell>{invoice.created_at ? formatDateTime(invoice.created_at) : '-'}</TableCell>
                <TableCell>{formatPriceOrDash(invoice.subtotal)}</TableCell>
                <TableCell>{formatPriceOrDash(invoice.discount)}</TableCell>
                <TableCell className="font-bold">{formatPriceOrDash(invoice.total)} تومان</TableCell>
            </TableRow>
            {expanded && (
                <TableRow>
                    <TableCell colSpan={9} className="bg-muted/40">
                        <InvoiceExpandedDetails invoice={invoice} />
                    </TableCell>
                </TableRow>
            )}
        </Fragment>
    )
}

interface InvoicesTabProps {
    invoices: ShiftDetailInvoice[]
    expandedInvoiceId: number | null
    onToggleInvoice: (invoiceId: number) => void
}

export function InvoicesTab({ invoices, expandedInvoiceId, onToggleInvoice }: InvoicesTabProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[48px]" />
                        <TableHead>شماره فاکتور</TableHead>
                        <TableHead>مشتری</TableHead>
                        <TableHead>وضعیت</TableHead>
                        <TableHead>نوع فروش</TableHead>
                        <TableHead>زمان ثبت</TableHead>
                        <TableHead>جمع</TableHead>
                        <TableHead>تخفیف</TableHead>
                        <TableHead>مبلغ نهایی</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {invoices.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={9}>فاکتوری در این شیفت ثبت نشده است</TableCell>
                        </TableRow>
                    ) : (
                        invoices.map((invoice) => (
                            <InvoiceRow
                                key={invoice.id}
                                invoice={invoice}
                                expanded={expandedInvoiceId === invoice.id}
                                onToggle={onToggleInvoice}
                            />
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
