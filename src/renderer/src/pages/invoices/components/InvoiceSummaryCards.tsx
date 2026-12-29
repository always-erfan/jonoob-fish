import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { InfoRow } from '@/components/common/InfoRow'
import { formatDateTime, formatPrice } from '@/libs/format'
import { Banknote, Calendar, Clock, Phone, User } from 'lucide-react'
import type { InvoiceDetail } from 'src/shared/types'
import { saleTypeLabels } from '../invoiceLabels'

export function InvoiceSummaryCards({ detail }: { detail: InvoiceDetail }) {
    const invoice = detail.invoice
    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <Card>
                <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4" />اطلاعات مشتری</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    <InfoRow label="نام مشتری:" value={detail.customer_name || 'بدون مشتری'} />
                    <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">شماره تماس:</span>
                        <span className="flex items-center gap-1 font-medium"><Phone className="h-3.5 w-3.5 text-muted-foreground" />{detail.customer_phone || '-'}</span>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Calendar className="h-4 w-4" />اطلاعات ثبت</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    <InfoRow label="تاریخ ثبت:" value={invoice.created_at ? formatDateTime(invoice.created_at) : '-'} />
                    <InfoRow label="نوع فروش:" value={saleTypeLabels[invoice.sale_type ?? 'normal'] ?? '-'} />
                    <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">کاربر ثبت‌کننده:</span>
                        <span className="flex items-center gap-1 font-medium"><Clock className="h-3.5 w-3.5 text-muted-foreground" />{detail.user_name || `#${invoice.user_id}`}</span>
                    </div>
                    <InfoRow label="شیفت:" value={`#${invoice.shift_id}`} />
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Banknote className="h-4 w-4" />خلاصه مالی</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    <InfoRow label="جمع جزء:" value={`${formatPrice(invoice.subtotal)} تومان`} />
                    <InfoRow label="تخفیف:" value={`-${formatPrice(invoice.discount)} تومان`} />
                    <div className="flex justify-between gap-4 border-t pt-2 text-base font-bold">
                        <span>مبلغ کل:</span><span className="text-primary">{formatPrice(invoice.total)} تومان</span>
                    </div>
                    {invoice.remaining_credit > 0 && <InfoRow label="نسیه باقی‌مانده:" value={`${formatPrice(invoice.remaining_credit)} تومان`} />}
                </CardContent>
            </Card>
        </div>
    )
}
