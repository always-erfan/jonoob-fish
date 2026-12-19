import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { customerService } from '@/services/customer.service'
import { invoiceService } from '@/services/invoice.service'
import { creditService } from '@/services/credit.service'
import { SettlementModal } from './SettlementModal'
import { toast } from 'sonner'
import {
    ArrowRight,
    User,
    Phone,
    MapPin,
    StickyNote,
    DollarSign,
    FileText,
    CreditCard,
    Banknote,
    History,
    TrendingUp,
    TrendingDown,
} from 'lucide-react'
import type { Customer, Payment, Invoice, CreditInvoiceInfo, CustomerLedgerEntry } from 'src/shared/types'

export function CustomerProfilePage() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [customer, setCustomer] = useState<Customer | null>(null)
    const [invoices, setInvoices] = useState<Invoice[]>([])
    const [payments, setPayments] = useState<Payment[]>([])
    const [creditInvoices, setCreditInvoices] = useState<CreditInvoiceInfo[]>([])
    const [ledger, setLedger] = useState<CustomerLedgerEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showSettlementModal, setShowSettlementModal] = useState(false)

    useEffect(() => {
        if (id) {
            loadCustomerData(Number(id))
        }
    }, [id])

    const loadCustomerData = async (customerId: number) => {
        setIsLoading(true)
        try {
            // Load customer
            const customerData = await customerService.getById(customerId)
            if (!customerData) {
                toast.error('مشتری یافت نشد')
                navigate('/customers')
                return
            }
            setCustomer(customerData)

            // Load all invoices and filter by customer
            const invoicesResult = await window.api.invoices.getAll()
            if (invoicesResult.success && invoicesResult.data) {
                const customerInvoices = invoicesResult.data.filter(
                    (inv) => inv.customer_id === customerId
                )
                setInvoices(customerInvoices.sort((a, b) =>
                    new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()
                ))
            }

            // Load payments
            const customerPayments = await invoiceService.getByCustomer(customerId)
            setPayments(customerPayments.sort((a, b) =>
                new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()
            ))

            // Load credit invoices
            const creditInvData = await creditService.getCreditInvoices(customerId)
            setCreditInvoices(creditInvData)

            // Load ledger
            const ledgerData = await creditService.getCustomerLedger(customerId)
            setLedger(ledgerData)
        } catch (error) {
            toast.error('خطا در بارگذاری اطلاعات مشتری')
        } finally {
            setIsLoading(false)
        }
    }

    const handleSettlementSuccess = () => {
        if (customer) {
            loadCustomerData(customer.id!)
        }
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const formatDateTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('fa-IR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
    const totalCredit = payments.filter(p => p.is_credit === 1).reduce((sum, p) => sum + p.amount, 0)
    const totalInvoices = invoices.length
    const totalOutstanding = creditInvoices.reduce((sum, inv) => sum + inv.remaining, 0)

    const getPaymentMethodName = (method: string) => {
        const map: Record<string, string> = {
            cash: 'نقدی',
            card: 'کارت بانکی',
            credit: 'نسیه',
            transfer: 'انتقال وجه',
            mixed: 'ترکیبی',
            check: 'چک',
        }
        return map[method] || method
    }

    const getInvoiceStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return <Badge variant="default">تکمیل شده</Badge>
            case 'voided':
                return <Badge variant="destructive">باطل شده</Badge>
            case 'draft':
                return <Badge variant="secondary">پیش‌نویس</Badge>
            default:
                return <Badge>{status}</Badge>
        }
    }

    const getTransactionTypeLabel = (type: string) => {
        const map: Record<string, { label: string; color: string }> = {
            credit_created: { label: 'ایجاد بدهی', color: 'text-destructive' },
            payment_received: { label: 'پرداخت دریافتی', color: 'text-green-600' },
            manual_adjustment: { label: 'تنظیم دستی', color: 'text-blue-600' },
        }
        return map[type] || { label: type, color: '' }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">در حال بارگذاری...</p>
            </div>
        )
    }

    if (!customer) {
        return null
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/customers')}>
                        <ArrowRight className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <User className="h-8 w-8 text-primary" />
                            {customer.name}
                        </h1>
                        <p className="text-muted-foreground">پروفایل مشتری</p>
                    </div>
                </div>
                {customer.credit > 0 && (
                    <Button onClick={() => setShowSettlementModal(true)} className="bg-green-600 hover:bg-green-700">
                        <DollarSign className="ml-2 h-4 w-4" />
                        پرداخت بدهی ({formatPrice(customer.credit)} تومان)
                    </Button>
                )}
            </div>

            {/* Customer Info Cards */}
            <div className="grid gap-6 md:grid-cols-4">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">اطلاعات تماس</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span>{customer.phone || 'ثبت نشده'}</span>
                        </div>
                        <div className="flex items-start gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <span>{customer.address || 'ثبت نشده'}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">مانده بدهی</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${customer.credit > 0 ? 'text-destructive' : 'text-green-600'}`}>
                            {formatPrice(customer.credit)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">تومان</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">آمار کلی</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">تعداد فاکتور:</span>
                            <span className="font-bold">{totalInvoices}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">مجموع پرداخت‌ها:</span>
                            <span className="font-bold">{formatPrice(totalPaid)}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">فاکتورهای باز</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{creditInvoices.length}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            مجموع: {formatPrice(totalOutstanding)} تومان
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Notes */}
            {customer.notes && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <StickyNote className="h-4 w-4" />
                            یادداشت‌ها
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm">{customer.notes}</p>
                    </CardContent>
                </Card>
            )}

            {/* Tabs */}
            <Tabs defaultValue="invoices" className="space-y-4" dir='rtl'>
                <TabsList>
                    <TabsTrigger value="invoices">
                        <FileText className="ml-2 h-4 w-4" />
                        فاکتورها ({invoices.length})
                    </TabsTrigger>
                    <TabsTrigger value="credit">
                        <CreditCard className="ml-2 h-4 w-4" />
                        بدهی‌ها ({creditInvoices.length})
                    </TabsTrigger>
                    <TabsTrigger value="payments">
                        <Banknote className="ml-2 h-4 w-4" />
                        پرداخت‌ها ({payments.length})
                    </TabsTrigger>
                    <TabsTrigger value="ledger">
                        <History className="ml-2 h-4 w-4" />
                        تاریخچه ({ledger.length})
                    </TabsTrigger>
                </TabsList>

                {/* All Invoices Tab */}
                <TabsContent value="invoices" dir='rtl'>
                    <Card>
                        <CardHeader>
                            <CardTitle>تاریخچه فاکتورها</CardTitle>
                            <CardDescription>
                                تمام فاکتورهای صادر شده برای این مشتری
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {invoices.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    فاکتوری ثبت نشده است
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>شماره فاکتور</TableHead>
                                            <TableHead>تاریخ</TableHead>
                                            <TableHead>مبلغ کل</TableHead>
                                            <TableHead>تخفیف</TableHead>
                                            <TableHead>وضعیت</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {invoices.map((invoice) => (
                                            <TableRow dir='rtl' key={invoice.id}>
                                                <TableCell className="font-mono text-sm text-right!">
                                                    <Button
                                                        variant="link"
                                                        className="h-auto p-0 font-mono text-sm"
                                                        onClick={() => navigate(`/invoices/${invoice.id}`)}
                                                    >
                                                        {invoice.invoice_number}
                                                    </Button>
                                                </TableCell>
                                                <TableCell>
                                                    {formatDateTime(invoice.created_at!)}
                                                </TableCell>
                                                <TableCell className="font-bold">
                                                    {formatPrice(invoice.total)} تومان
                                                </TableCell>
                                                <TableCell className="text-destructive">
                                                    {invoice.discount > 0
                                                        ? `-${formatPrice(invoice.discount)}`
                                                        : '-'}
                                                </TableCell>
                                                <TableCell>
                                                    {getInvoiceStatusBadge(invoice.status)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Credit Invoices Tab */}
                <TabsContent value="credit">
                    <Card>
                        <CardHeader>
                            <CardTitle>فاکتورهای بدهکار</CardTitle>
                            <CardDescription>
                                فاکتورهایی که هنوز تسویه نشده‌اند
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {creditInvoices.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    فاکتور بدهکاری وجود ندارد
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>شماره فاکتور</TableHead>
                                            <TableHead>تاریخ</TableHead>
                                            <TableHead>مبلغ کل</TableHead>
                                            <TableHead>پرداخت شده</TableHead>
                                            <TableHead>باقی‌مانده</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {creditInvoices.map((invoice) => (
                                            <TableRow key={invoice.invoice_id}>
                                                <TableCell className="font-mono text-sm text-right!">
                                                    {invoice.invoice_number}
                                                </TableCell>
                                                <TableCell>
                                                    {formatDateTime(invoice.created_at)}
                                                </TableCell>
                                                <TableCell>
                                                    {formatPrice(invoice.total)} تومان
                                                </TableCell>
                                                <TableCell className="text-green-600">
                                                    {formatPrice(invoice.paid)} تومان
                                                </TableCell>
                                                <TableCell className="text-destructive font-bold">
                                                    {formatPrice(invoice.remaining)} تومان
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Payments Tab */}
                <TabsContent value="payments">
                    <Card>
                        <CardHeader>
                            <CardTitle>تاریخچه پرداخت‌ها</CardTitle>
                            <CardDescription>
                                تمام پرداخت‌های انجام شده توسط این مشتری
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {payments.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    پرداختی ثبت نشده است
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>تاریخ</TableHead>
                                            <TableHead>مبلغ</TableHead>
                                            <TableHead>روش پرداخت</TableHead>
                                            <TableHead>شماره پیگیری</TableHead>
                                            <TableHead>نوع</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payments.map((payment) => (
                                            <TableRow key={payment.id}>
                                                <TableCell>
                                                    {formatDateTime(payment.created_at!)}
                                                </TableCell>
                                                <TableCell className="font-bold">
                                                    {formatPrice(payment.amount)} تومان
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {payment.method === 'cash' && <Banknote className="h-4 w-4" />}
                                                        {payment.method === 'card' && <CreditCard className="h-4 w-4" />}
                                                        {payment.method === 'check' && <FileText className="h-4 w-4" />}
                                                        {getPaymentMethodName(payment.method)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs">
                                                    {payment.trace_number || '-'}
                                                </TableCell>
                                                <TableCell>
                                                    {payment.is_credit === 1 ? (
                                                        <Badge variant="destructive">نسیه</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">عادی</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Ledger Tab */}
                <TabsContent value="ledger">
                    <Card>
                        <CardHeader>
                            <CardTitle>دفتر کل بدهی</CardTitle>
                            <CardDescription>
                                تاریخچه کامل تراکنش‌های بدهی و پرداخت
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {ledger.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    تراکنشی ثبت نشده است
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>تاریخ</TableHead>
                                            <TableHead>نوع</TableHead>
                                            <TableHead>شرح</TableHead>
                                            <TableHead>مبلغ</TableHead>
                                            <TableHead>مانده</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {ledger.map((entry) => {
                                            const typeInfo = getTransactionTypeLabel(entry.type)
                                            return (
                                                <TableRow key={entry.id}>
                                                    <TableCell>
                                                        {formatDateTime(entry.created_at)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className={typeInfo.color}>
                                                            {typeInfo.label}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-sm">
                                                        {entry.description || '-'}
                                                        {entry.invoice_number && (
                                                            <span className="text-xs text-muted-foreground mr-2">
                                                                ({entry.invoice_number})
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className={`font-bold ${entry.amount > 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                        {entry.amount > 0 ? '+' : ''}{formatPrice(entry.amount)}
                                                    </TableCell>
                                                    <TableCell className="font-medium">
                                                        {formatPrice(entry.balance_after)}
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Settlement Modal */}
            {customer && (
                <SettlementModal
                    isOpen={showSettlementModal}
                    onClose={() => setShowSettlementModal(false)}
                    customerId={customer.id!}
                    customerName={customer.name}
                    onSuccess={handleSettlementSuccess}
                />
            )}
        </div>
    )
}