import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatNumber, formatPrice } from '@/libs/format'
import { Edit, Eye, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { InvoiceListItem } from 'src/shared/types'
import { saleTypeLabels } from '../invoiceLabels'
import { InvoiceStatusBadge } from './InvoiceStatusBadge'

interface InvoicesTableProps {
    invoices: InvoiceListItem[]
    isLoading: boolean
    onDelete: (invoice: InvoiceListItem) => void
}

function InvoiceRow({ invoice, onDelete }: { invoice: InvoiceListItem; onDelete: (invoice: InvoiceListItem) => void }) {
    const navigate = useNavigate()
    return (
        <TableRow>
            <TableCell className="font-mono text-xs">{invoice.invoice_number}</TableCell>
            <TableCell>{invoice.created_at ? formatDateTime(invoice.created_at) : '-'}</TableCell>
            <TableCell>
                {invoice.customer_name ? (
                    <div>
                        <div className="font-medium">{invoice.customer_name}</div>
                        {invoice.customer_phone && <div className="text-xs text-muted-foreground">{invoice.customer_phone}</div>}
                    </div>
                ) : <span className="text-muted-foreground">-</span>}
            </TableCell>
            <TableCell>{formatNumber(invoice.item_count ?? 0)}</TableCell>
            <TableCell className="font-bold">{formatPrice(invoice.total)} تومان</TableCell>
            <TableCell className={invoice.discount > 0 ? 'text-destructive' : ''}>
                {invoice.discount > 0 ? `-${formatPrice(invoice.discount)}` : '-'}
            </TableCell>
            <TableCell>{saleTypeLabels[invoice.sale_type ?? 'normal'] ?? invoice.sale_type}</TableCell>
            <TableCell><InvoiceStatusBadge status={invoice.status} /></TableCell>
            <TableCell>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" title="مشاهده فاکتور" onClick={() => navigate(`/invoices/${invoice.id}`)}>
                        <Eye className="h-4 w-4" />
                    </Button>
                    {invoice.status !== 'voided' && (
                        <Button variant="ghost" size="icon" title="ویرایش فاکتور" onClick={() => navigate(`/invoices/${invoice.id}?edit=1`)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                    )}
                    <Button variant="ghost" size="icon" title="حذف فاکتور" onClick={() => onDelete(invoice)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    )
}

export function InvoicesTable({ invoices, isLoading, onDelete }: InvoicesTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>شماره فاکتور</TableHead>
                        <TableHead>تاریخ و زمان</TableHead>
                        <TableHead>مشتری</TableHead>
                        <TableHead>اقلام</TableHead>
                        <TableHead>مبلغ کل</TableHead>
                        <TableHead>تخفیف</TableHead>
                        <TableHead>نوع فروش</TableHead>
                        <TableHead>وضعیت</TableHead>
                        <TableHead>عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={9} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : invoices.length === 0 ? (
                        <TableRow><TableCell colSpan={9} className="py-8 text-center">فاکتوری یافت نشد</TableCell></TableRow>
                    ) : invoices.map((invoice) => <InvoiceRow key={invoice.id} invoice={invoice} onDelete={onDelete} />)}
                </TableBody>
            </Table>
        </div>
    )
}
