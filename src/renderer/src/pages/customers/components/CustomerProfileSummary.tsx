import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/libs/format'
import { MapPin, Phone, StickyNote } from 'lucide-react'
import type { Customer } from 'src/shared/types'

interface CustomerProfileSummaryProps {
    customer: Customer
    totalInvoices: number
    totalPaid: number
    openInvoices: number
    totalOutstanding: number
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">{title}</CardTitle></CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}

export function CustomerProfileSummary({ customer, totalInvoices, totalPaid, openInvoices, totalOutstanding }: CustomerProfileSummaryProps) {
    return (
        <>
            <div className="grid gap-6 md:grid-cols-4">
                <InfoCard title="اطلاعات تماس">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" /><span>{customer.phone || 'ثبت نشده'}</span></div>
                        <div className="flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" /><span>{customer.address || 'ثبت نشده'}</span></div>
                    </div>
                </InfoCard>
                <InfoCard title="مانده بدهی">
                    <div className={`text-2xl font-bold ${customer.credit > 0 ? 'text-destructive' : 'text-green-600'}`}>{formatPrice(customer.credit)}</div>
                    <p className="mt-1 text-xs text-muted-foreground">تومان</p>
                </InfoCard>
                <InfoCard title="آمار کلی">
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm"><span className="text-muted-foreground">تعداد فاکتور:</span><span className="font-bold">{totalInvoices}</span></div>
                        <div className="flex justify-between text-sm"><span className="text-muted-foreground">مجموع پرداخت‌ها:</span><span className="font-bold">{formatPrice(totalPaid)}</span></div>
                    </div>
                </InfoCard>
                <InfoCard title="فاکتورهای باز">
                    <div className="text-2xl font-bold">{openInvoices}</div>
                    <p className="mt-1 text-xs text-muted-foreground">مجموع: {formatPrice(totalOutstanding)} تومان</p>
                </InfoCard>
            </div>
            {customer.notes && (
                <Card>
                    <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-medium"><StickyNote className="h-4 w-4" />یادداشت‌ها</CardTitle></CardHeader>
                    <CardContent><p className="text-sm">{customer.notes}</p></CardContent>
                </Card>
            )}
        </>
    )
}
