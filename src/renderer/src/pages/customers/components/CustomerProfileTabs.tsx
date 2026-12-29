import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDateTime, formatPrice } from '@/libs/format'
import { Banknote, CreditCard, FileText, History } from 'lucide-react'
import type { CreditInvoiceInfo, CustomerLedgerEntry, Invoice, Payment } from 'src/shared/types'
import { paymentMethodLabels } from '@/pages/invoices/invoiceLabels'
import { getTransactionType } from '../customerProfileUtils'

interface CustomerProfileTabsProps {
    invoices: Invoice[]
    creditInvoices: CreditInvoiceInfo[]
    payments: Payment[]
    ledger: CustomerLedgerEntry[]
    onOpenInvoice: (id: number) => void
}

function EmptyRow({ message }: { message: string }) {
    return <p className="py-8 text-center text-muted-foreground">{message}</p>
}

function ProfileStatusBadge({ status }: { status: string }) {
    if (status === 'completed') return <Badge variant="default">تکمیل شده</Badge>
    if (status === 'voided') return <Badge variant="destructive">باطل شده</Badge>
    if (status === 'draft') return <Badge variant="secondary">پیش‌نویس</Badge>
    return <Badge>{status}</Badge>
}

function InvoicesTab({ invoices, onOpenInvoice }: Pick<CustomerProfileTabsProps, 'invoices' | 'onOpenInvoice'>) {
    return (
        <Card>
            <CardHeader><CardTitle>تاریخچه فاکتورها</CardTitle><CardDescription>تمام فاکتورهای صادر شده برای این مشتری</CardDescription></CardHeader>
            <CardContent>
                {invoices.length === 0 ? <EmptyRow message="فاکتوری ثبت نشده است" /> : (
                    <Table>
                        <TableHeader><TableRow><TableHead>شماره فاکتور</TableHead><TableHead>تاریخ</TableHead><TableHead>مبلغ کل</TableHead><TableHead>تخفیف</TableHead><TableHead>وضعیت</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {invoices.map((invoice) => (
                                <TableRow dir="rtl" key={invoice.id}>
                                    <TableCell className="text-right! font-mono text-sm">
                                        <Button variant="link" className="h-auto p-0 font-mono text-sm" onClick={() => onOpenInvoice(invoice.id!)}>{invoice.invoice_number}</Button>
                                    </TableCell>
                                    <TableCell>{formatDateTime(invoice.created_at!)}</TableCell>
                                    <TableCell className="font-bold">{formatPrice(invoice.total)} تومان</TableCell>
                                    <TableCell className="text-destructive">{invoice.discount > 0 ? `-${formatPrice(invoice.discount)}` : '-'}</TableCell>
                                    <TableCell><ProfileStatusBadge status={invoice.status} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}

function CreditTab({ creditInvoices }: { creditInvoices: CreditInvoiceInfo[] }) {
    return (
        <Card>
            <CardHeader><CardTitle>فاکتورهای بدهکار</CardTitle><CardDescription>فاکتورهایی که هنوز تسویه نشده‌اند</CardDescription></CardHeader>
            <CardContent>
                {creditInvoices.length === 0 ? <EmptyRow message="فاکتور بدهکاری وجود ندارد" /> : (
                    <Table>
                        <TableHeader><TableRow><TableHead>شماره فاکتور</TableHead><TableHead>تاریخ</TableHead><TableHead>مبلغ کل</TableHead><TableHead>پرداخت شده</TableHead><TableHead>باقی‌مانده</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {creditInvoices.map((invoice) => (
                                <TableRow key={invoice.invoice_id}>
                                    <TableCell className="text-right! font-mono text-sm">{invoice.invoice_number}</TableCell>
                                    <TableCell>{formatDateTime(invoice.created_at)}</TableCell>
                                    <TableCell>{formatPrice(invoice.total)} تومان</TableCell>
                                    <TableCell className="text-green-600">{formatPrice(invoice.paid)} تومان</TableCell>
                                    <TableCell className="font-bold text-destructive">{formatPrice(invoice.remaining)} تومان</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}

function PaymentsTab({ payments }: { payments: Payment[] }) {
    return (
        <Card>
            <CardHeader><CardTitle>تاریخچه پرداخت‌ها</CardTitle><CardDescription>تمام پرداخت‌های انجام شده توسط این مشتری</CardDescription></CardHeader>
            <CardContent>
                {payments.length === 0 ? <EmptyRow message="پرداختی ثبت نشده است" /> : (
                    <Table>
                        <TableHeader><TableRow><TableHead>تاریخ</TableHead><TableHead>مبلغ</TableHead><TableHead>روش پرداخت</TableHead><TableHead>شماره پیگیری</TableHead><TableHead>نوع</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {payments.map((payment) => (
                                <TableRow key={payment.id}>
                                    <TableCell>{formatDateTime(payment.created_at!)}</TableCell>
                                    <TableCell className="font-bold">{formatPrice(payment.amount)} تومان</TableCell>
                                    <TableCell><div className="flex items-center gap-2">{payment.method === 'cash' && <Banknote className="h-4 w-4" />}{payment.method === 'card' && <CreditCard className="h-4 w-4" />}{payment.method === 'check' && <FileText className="h-4 w-4" />}{paymentMethodLabels[payment.method] ?? payment.method}</div></TableCell>
                                    <TableCell className="font-mono text-xs">{payment.trace_number || '-'}</TableCell>
                                    <TableCell>{payment.is_credit === 1 ? <Badge variant="destructive">نسیه</Badge> : <Badge variant="secondary">عادی</Badge>}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}

function LedgerTab({ ledger }: { ledger: CustomerLedgerEntry[] }) {
    return (
        <Card>
            <CardHeader><CardTitle>دفتر کل بدهی</CardTitle><CardDescription>تاریخچه کامل تراکنش‌های بدهی و پرداخت</CardDescription></CardHeader>
            <CardContent>
                {ledger.length === 0 ? <EmptyRow message="تراکنشی ثبت نشده است" /> : (
                    <Table>
                        <TableHeader><TableRow><TableHead>تاریخ</TableHead><TableHead>نوع</TableHead><TableHead>شرح</TableHead><TableHead>مبلغ</TableHead><TableHead>مانده</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {ledger.map((entry) => {
                                const typeInfo = getTransactionType(entry.type)
                                return (
                                    <TableRow key={entry.id}>
                                        <TableCell>{formatDateTime(entry.created_at)}</TableCell>
                                        <TableCell><span className={typeInfo.color}>{typeInfo.label}</span></TableCell>
                                        <TableCell className="text-sm">{entry.description || '-'}{entry.invoice_number && <span className="mr-2 text-xs text-muted-foreground">({entry.invoice_number})</span>}</TableCell>
                                        <TableCell className={`font-bold ${entry.amount > 0 ? 'text-destructive' : 'text-green-600'}`}>{entry.amount > 0 ? '+' : ''}{formatPrice(entry.amount)}</TableCell>
                                        <TableCell className="font-medium">{formatPrice(entry.balance_after)}</TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}

export function CustomerProfileTabs({ invoices, creditInvoices, payments, ledger, onOpenInvoice }: CustomerProfileTabsProps) {
    return (
        <Tabs defaultValue="invoices" className="space-y-4" dir="rtl">
            <TabsList>
                <TabsTrigger value="invoices"><FileText className="ml-2 h-4 w-4" />فاکتورها ({invoices.length})</TabsTrigger>
                <TabsTrigger value="credit"><CreditCard className="ml-2 h-4 w-4" />بدهی‌ها ({creditInvoices.length})</TabsTrigger>
                <TabsTrigger value="payments"><Banknote className="ml-2 h-4 w-4" />پرداخت‌ها ({payments.length})</TabsTrigger>
                <TabsTrigger value="ledger"><History className="ml-2 h-4 w-4" />تاریخچه ({ledger.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="invoices" dir="rtl"><InvoicesTab invoices={invoices} onOpenInvoice={onOpenInvoice} /></TabsContent>
            <TabsContent value="credit"><CreditTab creditInvoices={creditInvoices} /></TabsContent>
            <TabsContent value="payments"><PaymentsTab payments={payments} /></TabsContent>
            <TabsContent value="ledger"><LedgerTab ledger={ledger} /></TabsContent>
        </Tabs>
    )
}
