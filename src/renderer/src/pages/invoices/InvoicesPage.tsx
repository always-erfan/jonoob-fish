import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { invoiceService } from '@/services/invoice.service'
import { logger } from '@/utils/logger'
import { Edit, Eye, FileText, FilterX, Search, Trash2 } from 'lucide-react'
import type { InvoiceListItem, InvoiceStatus, SaleType } from 'src/shared/types'

const formatPrice = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatNumber = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(value)

const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString('fa-IR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    })

const saleTypeLabels: Record<string, string> = {
    normal: 'عادی',
    miscellaneous: 'متفرقه',
    non_printed: 'بدون پرینت',
}

const statusLabels: Record<string, string> = {
    draft: 'پیش‌نویس',
    completed: 'تکمیل‌شده',
    voided: 'باطل‌شده',
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
    if (status === 'completed') {
        return <Badge variant="default">{statusLabels[status]}</Badge>
    }
    if (status === 'voided') {
        return <Badge variant="destructive">{statusLabels[status]}</Badge>
    }
    return <Badge variant="secondary">{statusLabels[status]}</Badge>
}

export function InvoicesPage() {
    const navigate = useNavigate()
    const [invoices, setInvoices] = useState<InvoiceListItem[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all')
    const [saleTypeFilter, setSaleTypeFilter] = useState<SaleType | 'all'>('all')
    const [isLoading, setIsLoading] = useState(false)
    const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceListItem | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const loadInvoices = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await invoiceService.list({
                page,
                pageSize,
                search: searchQuery,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                status: statusFilter,
                saleType: saleTypeFilter,
                sortBy: 'created_at',
                sortOrder: 'desc',
            })
            if (result) {
                setInvoices(result.items)
                setTotal(result.total)
                if (page > result.totalPages) {
                    setPage(result.totalPages)
                }
            } else {
                setInvoices([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load invoices', error)
            setInvoices([])
            setTotal(0)
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchQuery, startDate, endDate, statusFilter, saleTypeFilter])

    useEffect(() => {
        loadInvoices()
    }, [loadInvoices])

    const updateFilter = (setter: (value: string) => void, value: string) => {
        setter(value)
        setPage(1)
    }

    const clearFilters = () => {
        setSearchQuery('')
        setStartDate('')
        setEndDate('')
        setStatusFilter('all')
        setSaleTypeFilter('all')
        setPage(1)
    }

    const handlePageSizeChange = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const handleDeleteInvoice = async () => {
        if (!invoiceToDelete?.id) return
        setIsDeleting(true)
        try {
            const deleted = await invoiceService.delete(invoiceToDelete.id)
            if (deleted) {
                setInvoiceToDelete(null)
                await loadInvoices()
            }
        } finally {
            setIsDeleting(false)
        }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)
    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        startDate !== '' ||
        endDate !== '' ||
        statusFilter !== 'all' ||
        saleTypeFilter !== 'all'

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <FileText className="h-7 w-7 text-primary" />
                        فاکتورها
                    </h1>
                    <p className="text-muted-foreground">
                        مشاهده، جستجو و مدیریت فاکتورهای فروش
                    </p>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
                    <div className="relative xl:col-span-2">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="جستجوی شماره فاکتور، مشتری، تلفن یا کالا..."
                            value={searchQuery}
                            onChange={(e) => updateFilter(setSearchQuery, e.target.value)}
                            className="pr-10"
                        />
                    </div>
                    <div>
                        <Input
                            type="date"
                            aria-label="از تاریخ"
                            value={startDate}
                            onChange={(e) => updateFilter(setStartDate, e.target.value)}
                            dir="ltr"
                        />
                    </div>
                    <div>
                        <Input
                            type="date"
                            aria-label="تا تاریخ"
                            value={endDate}
                            onChange={(e) => updateFilter(setEndDate, e.target.value)}
                            dir="ltr"
                        />
                    </div>
                    <Select
                        value={statusFilter}
                        onValueChange={(value) => {
                            setStatusFilter(value as InvoiceStatus | 'all')
                            setPage(1)
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="وضعیت" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                            <SelectItem value="completed">تکمیل‌شده</SelectItem>
                            <SelectItem value="draft">پیش‌نویس</SelectItem>
                            <SelectItem value="voided">باطل‌شده</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select
                        value={saleTypeFilter}
                        onValueChange={(value) => {
                            setSaleTypeFilter(value as SaleType | 'all')
                            setPage(1)
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="نوع فروش" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">همه انواع فروش</SelectItem>
                            <SelectItem value="normal">عادی</SelectItem>
                            <SelectItem value="miscellaneous">متفرقه</SelectItem>
                            <SelectItem value="non_printed">بدون پرینت</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                {hasActiveFilters && (
                    <div className="mt-3 flex justify-end">
                        <Button variant="ghost" size="sm" onClick={clearFilters}>
                            <FilterX className="ml-2 h-4 w-4" />
                            پاک کردن فیلترها
                        </Button>
                    </div>
                )}
            </div>

            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">
                        لیست فاکتورها
                        <span className="mr-2 text-sm font-normal text-muted-foreground">
                            ({formatPrice(total)} فاکتور)
                        </span>
                    </h2>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">تعداد در صفحه:</span>
                        <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                            <SelectTrigger className="h-9 w-[88px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {[10, 20, 50].map((size) => (
                                    <SelectItem key={size} value={String(size)}>
                                        {formatPrice(size)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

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
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-8">
                                        در حال بارگذاری...
                                    </TableCell>
                                </TableRow>
                            ) : invoices.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-8">
                                        فاکتوری یافت نشد
                                    </TableCell>
                                </TableRow>
                            ) : (
                                invoices.map((invoice) => (
                                    <TableRow key={invoice.id}>
                                        <TableCell className="font-mono text-xs">
                                            {invoice.invoice_number}
                                        </TableCell>
                                        <TableCell>
                                            {invoice.created_at
                                                ? formatDateTime(invoice.created_at)
                                                : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {invoice.customer_name ? (
                                                <div>
                                                    <div className="font-medium">
                                                        {invoice.customer_name}
                                                    </div>
                                                    {invoice.customer_phone && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {invoice.customer_phone}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {formatNumber(invoice.item_count ?? 0)}
                                        </TableCell>
                                        <TableCell className="font-bold">
                                            {formatPrice(invoice.total)} تومان
                                        </TableCell>
                                        <TableCell
                                            className={
                                                invoice.discount > 0 ? 'text-destructive' : ''
                                            }
                                        >
                                            {invoice.discount > 0
                                                ? `-${formatPrice(invoice.discount)}`
                                                : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {saleTypeLabels[invoice.sale_type ?? 'normal'] ??
                                                invoice.sale_type}
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge status={invoice.status} />
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    title="مشاهده فاکتور"
                                                    onClick={() => navigate(`/invoices/${invoice.id}`)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                {invoice.status !== 'voided' && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title="ویرایش فاکتور"
                                                        onClick={() =>
                                                            navigate(`/invoices/${invoice.id}?edit=1`)
                                                        }
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    title="حذف فاکتور"
                                                    onClick={() => setInvoiceToDelete(invoice)}
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                        <div className="text-sm text-muted-foreground">
                            نمایش {formatNumber(fromItem)} تا {formatNumber(toItem)} از{' '}
                            {formatNumber(total)} فاکتور
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(1)}
                                disabled={page <= 1 || isLoading}
                            >
                                اول
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                                disabled={page <= 1 || isLoading}
                            >
                                قبلی
                            </Button>
                            <span className="px-2 text-sm text-muted-foreground">
                                صفحه {formatNumber(page)} از {formatNumber(totalPages)}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                                disabled={page >= totalPages || isLoading}
                            >
                                بعدی
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(totalPages)}
                                disabled={page >= totalPages || isLoading}
                            >
                                آخر
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <AlertDialog
                open={Boolean(invoiceToDelete)}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) setInvoiceToDelete(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            حذف فاکتور {invoiceToDelete?.invoice_number ?? ''}؟
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            فاکتور به‌طور کامل حذف می‌شود و قابل بازگشت نیست. موجودی کالا،
                            پرداخت‌ها، چک‌های در انتظار وصول، نسیه مشتری و انعام‌های مرتبط نیز
                            به‌صورت خودکار اصلاح می‌شوند.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>انصراف</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={isDeleting}
                            onClick={(event) => {
                                event.preventDefault()
                                void handleDeleteInvoice()
                            }}
                        >
                            {isDeleting ? 'در حال حذف...' : 'حذف فاکتور'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
