import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { formatPrice } from '@/libs/format'
import type { CreditInvoiceInfo } from 'src/shared/types'

interface SettlementInvoiceListProps {
    invoices: CreditInvoiceInfo[]
    selectedIds: number[]
    onSelectAll: () => void
    onSelectInvoice: (invoiceId: number) => void
}

export function SettlementInvoiceList({ invoices, selectedIds, onSelectAll, onSelectInvoice }: SettlementInvoiceListProps) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label>فاکتورهای بدهکار</Label>
                <Button variant="ghost" size="sm" onClick={onSelectAll} disabled={invoices.length === 0}>
                    {selectedIds.length === invoices.length && invoices.length > 0 ? 'لغو انتخاب همه' : 'انتخاب همه'}
                </Button>
            </div>
            <ScrollArea className="h-[200px] rounded-md border p-3">
                {invoices.length === 0 ? (
                    <p className="py-8 text-center text-muted-foreground">فاکتور بدهکاری وجود ندارد</p>
                ) : (
                    <div className="space-y-2">
                        {invoices.map((invoice) => (
                            <div key={invoice.invoice_id} className="flex items-center space-x-2 space-x-reverse rounded-md border p-2 hover:bg-muted/50">
                                <Checkbox id={`invoice-${invoice.invoice_id}`} checked={selectedIds.includes(invoice.invoice_id)} onCheckedChange={() => onSelectInvoice(invoice.invoice_id)} />
                                <label htmlFor={`invoice-${invoice.invoice_id}`} className="flex flex-1 cursor-pointer items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="font-mono text-sm">{invoice.invoice_number}</span>
                                        <span className="text-xs text-muted-foreground">{new Date(invoice.created_at).toLocaleDateString('fa-IR')}</span>
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-medium">{formatPrice(invoice.remaining)} تومان</div>
                                        <div className="text-xs text-muted-foreground">از {formatPrice(invoice.total)} • پرداخت‌شده: {formatPrice(invoice.paid)}</div>
                                    </div>
                                </label>
                            </div>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
    )
}
