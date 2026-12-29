import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice } from '@/libs/format'
import { formatJalali } from '@/libs/jalali'
import { Banknote, CreditCard, FileText } from 'lucide-react'
import type { InvoiceDetail } from 'src/shared/types'
import { paymentMethodLabels } from '../invoiceLabels'

function PaymentMethodIcon({ method }: { method: string }) {
    if (method === 'card') return <CreditCard className="h-4 w-4" />
    if (method === 'check') return <FileText className="h-4 w-4" />
    return <Banknote className="h-4 w-4" />
}

function CheckDetails({ check }: { check: NonNullable<InvoiceDetail['payments'][number]['check']> }) {
    const status = check.status === 'cleared' ? 'وصول‌شده' : check.status === 'bounced' ? 'برگشتی' : 'در انتظار وصول'
    return (
        <div className="space-y-0.5">
            <div className="font-mono">{check.check_number}{check.bank_name ? ` • ${check.bank_name}` : ''}</div>
            <div className="text-muted-foreground">ثبت: {formatJalali(check.registered_date)} • سررسید: {formatJalali(check.due_date)}</div>
            <div>{status}</div>
        </div>
    )
}

export function InvoicePaymentsTable({ detail }: { detail: InvoiceDetail }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><CreditCard className="h-5 w-5" />پرداخت‌ها</CardTitle>
                <CardDescription>روش‌های پرداخت ثبت‌شده برای این فاکتور</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>روش پرداخت</TableHead><TableHead>مبلغ</TableHead><TableHead>کارت بانکی</TableHead><TableHead>جزئیات چک</TableHead><TableHead>شماره پیگیری</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {detail.payments.length === 0 ? (
                                <TableRow><TableCell colSpan={5} className="py-8 text-center">پرداختی برای این فاکتور ثبت نشده است</TableCell></TableRow>
                            ) : detail.payments.map((payment) => (
                                <TableRow key={payment.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <PaymentMethodIcon method={payment.method} />
                                            {paymentMethodLabels[payment.method] ?? payment.method}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold">{formatPrice(payment.amount)} تومان</TableCell>
                                    <TableCell>{payment.bank_card_name || payment.card_number_masked || '-'}</TableCell>
                                    <TableCell className="text-xs">{payment.check ? <CheckDetails check={payment.check} /> : '-'}</TableCell>
                                    <TableCell className="font-mono text-xs">{payment.trace_number || '-'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}
