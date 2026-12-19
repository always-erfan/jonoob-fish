import { useCallback, useEffect, useState } from 'react'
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
import { JalaliDateInput } from '@/components/common/JalaliDateInput'
import { CheckFormDialog } from './CheckFormDialog'
import { checkService } from '@/services/check.service'
import { formatJalali } from '@/libs/jalali'
import { logger } from '@/utils/logger'
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Edit,
    FileCheck2,
    FilterX,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    XCircle,
} from 'lucide-react'
import type { Check, CheckStatus, CheckSummary } from 'src/shared/types'

const formatPrice = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatNumber = (value: number) => new Intl.NumberFormat('fa-IR').format(value)

const statusLabels: Record<CheckStatus, string> = {
    pending: 'در انتظار وصول',
    cleared: 'وصول‌شده',
    bounced: 'برگشتی',
}

function CheckStatusBadge({ status }: { status: CheckStatus }) {
    if (status === 'cleared') return <Badge variant="default">{statusLabels[status]}</Badge>
    if (status === 'bounced') return <Badge variant="destructive">{statusLabels[status]}</Badge>
    return <Badge variant="secondary">{statusLabels[status]}</Badge>
}

type PendingAction = 'clear' | 'bounce' | 'pending' | 'delete'

const actionTitles: Record<PendingAction, string> = {
    clear: 'ثبت وصول چک',
    bounce: 'ثبت چک برگشتی',
    pending: 'بازگردانی به در انتظار وصول',
    delete: 'حذف چک',
}

export function ChecksPage() {
    const [checks, setChecks] = useState<Check[]>([])
    const [total, setTotal] = useState(0)
    const [summary, setSummary] = useState<CheckSummary | null>(null)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState<CheckStatus | 'all'>('all')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    const [showForm, setShowForm] = useState(false)
    const [editingCheck, setEditingCheck] = useState<Check | null>(null)
    const [actionCheck, setActionCheck] = useState<Check | null>(null)
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

    const loadChecks = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await checkService.list({
                page,
                pageSize,
                search: searchQuery,
                status: statusFilter,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                sortBy: 'created_at',
                sortOrder: 'desc',
            })
            if (result) {
                setChecks(result.items)
                setTotal(result.total)
                if (page > result.totalPages) {
                    setPage(result.totalPages)
                }
            } else {
                setChecks([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load checks', error)
            setChecks([])
            setTotal(0)
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchQuery, statusFilter, startDate, endDate])

    const loadSummary = useCallback(async () => {
        const data = await checkService.getSummary()
        setSummary(data)
    }, [])

    useEffect(() => {
        loadChecks()
    }, [loadChecks])

    useEffect(() => {
        loadSummary()
    }, [loadSummary])

    const reload = () => {
        loadChecks()
        loadSummary()
    }

    const clearFilters = () => {
        setSearchQuery('')
        setStatusFilter('all')
        setStartDate('')
        setEndDate('')
        setPage(1)
    }

    const openAction = (check: Check, action: PendingAction) => {
        setActionCheck(check)
        setPendingAction(action)
    }

    const closeAction = () => {
        setActionCheck(null)
        setPendingAction(null)
    }

    const confirmAction = async () => {
        if (!actionCheck || !pendingAction) return
        const id = actionCheck.id!
        let success = false
        if (pendingAction === 'clear') {
            success = Boolean(await checkService.clear(id))
        } else if (pendingAction === 'bounce') {
            success = await checkService.markBounced(id)
        } else if (pendingAction === 'pending') {
            success = await checkService.markPending(id)
        } else if (pendingAction === 'delete') {
            success = await checkService.delete(id)
        }
        if (success) reload()
        closeAction()
    }

    const openCreate = () => {
        setEditingCheck(null)
        setShowForm(true)
    }

    const openEdit = (check: Check) => {
        setEditingCheck(check)
        setShowForm(true)
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)
    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        statusFilter !== 'all' ||
        startDate !== '' ||
        endDate !== ''

    const actionDescription = (() => {
        if (!actionCheck) return ''
        const base = `چک شماره ${actionCheck.check_number} به مبلغ ${formatPrice(actionCheck.amount)} تومان برای ${actionCheck.customer_name || 'مشتری'}`
        if (pendingAction === 'clear') {
            return `${base} به عنوان وصول‌شده ثبت شود؟ در صورت باز بودن شیفت، مبلغ آن در آورده‌های شیفت لحاظ می‌شود.`
        }
        if (pendingAction === 'bounce') {
            return `${base} به عنوان چک برگشتی ثبت شود؟`
        }
        if (pendingAction === 'pending') {
            return `${base} به حالت در انتظار وصول برگردد؟ در صورت وصول قبلی، از آورده‌های شیفت مربوط حذف می‌شود.`
        }
        return `${base} حذف شود؟ این عمل قابل بازگشت نیست.`
    })()

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <FileCheck2 className="h-7 w-7 text-primary" />
                        لیست چک‌ها
                    </h1>
                    <p className="text-muted-foreground">
                        مدیریت چک‌های دریافتی، ثبت وصول و پیگیری چک‌های برگشتی
                    </p>
                </div>
                <Button onClick={openCreate}>
                    <Plus className="ml-2 h-4 w-4" />
                    ثبت چک جدید
                </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">در انتظار وصول</p>
                    <p className="mt-1 text-2xl font-bold text-amber-700">
                        {formatNumber(summary?.pending_count ?? 0)} فقره
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(summary?.pending_total ?? 0)} تومان
                    </p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">وصول‌شده</p>
                    <p className="mt-1 text-2xl font-bold text-green-700">
                        {formatNumber(summary?.cleared_count ?? 0)} فقره
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(summary?.cleared_total ?? 0)} تومان
                    </p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">برگشتی</p>
                    <p className="mt-1 text-2xl font-bold text-destructive">
                        {formatNumber(summary?.bounced_count ?? 0)} فقره
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(summary?.bounced_total ?? 0)} تومان
                    </p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">مجموع چک‌ها</p>
                    <p className="mt-1 text-2xl font-bold">{formatNumber(summary?.total ?? 0)} فقره</p>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                    <div className="relative xl:col-span-2">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="جستجوی شماره چک، بانک، مشتری، تلفن یا فاکتور..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                                setPage(1)
                            }}
                            className="pr-10"
                        />
                    </div>
                    <JalaliDateInput
                        value={startDate}
                        onChange={(value) => {
                            setStartDate(value)
                            setPage(1)
                        }}
                        ariaLabel="تاریخ ثبت از"
                        placeholder="از تاریخ ثبت"
                    />
                    <JalaliDateInput
                        value={endDate}
                        onChange={(value) => {
                            setEndDate(value)
                            setPage(1)
                        }}
                        ariaLabel="تاریخ ثبت تا"
                        placeholder="تا تاریخ ثبت"
                    />
                    <Select
                        value={statusFilter}
                        onValueChange={(value) => {
                            setStatusFilter(value as CheckStatus | 'all')
                            setPage(1)
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="وضعیت" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                            <SelectItem value="pending">در انتظار وصول</SelectItem>
                            <SelectItem value="cleared">وصول‌شده</SelectItem>
                            <SelectItem value="bounced">برگشتی</SelectItem>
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
                        لیست چک‌ها
                        <span className="mr-2 text-sm font-normal text-muted-foreground">
                            ({formatNumber(total)} چک)
                        </span>
                    </h2>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">تعداد در صفحه:</span>
                        <Select
                            value={String(pageSize)}
                            onValueChange={(value) => {
                                setPageSize(Number(value))
                                setPage(1)
                            }}
                        >
                            <SelectTrigger className="h-9 w-[88px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {[10, 20, 50].map((size) => (
                                    <SelectItem key={size} value={String(size)}>
                                        {formatNumber(size)}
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
                                <TableHead>شماره چک / بانک</TableHead>
                                <TableHead>مشتری</TableHead>
                                <TableHead>مبلغ</TableHead>
                                <TableHead>تاریخ ثبت</TableHead>
                                <TableHead>تاریخ سررسید</TableHead>
                                <TableHead>وضعیت</TableHead>
                                <TableHead>فاکتور</TableHead>
                                <TableHead className="w-[160px]">عملیات</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8">
                                        در حال بارگذاری...
                                    </TableCell>
                                </TableRow>
                            ) : checks.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8">
                                        چکی یافت نشد
                                    </TableCell>
                                </TableRow>
                            ) : (
                                checks.map((check) => (
                                    <TableRow key={check.id} dir="rtl">
                                        <TableCell>
                                            <div className="font-mono text-sm">{check.check_number}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {check.bank_name || 'بانک ثبت نشده'}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{check.customer_name || '-'}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {check.customer_phone || '-'}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-bold">
                                            {formatPrice(check.amount)} تومان
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {formatJalali(check.registered_date)}
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {formatJalali(check.due_date)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <CheckStatusBadge status={check.status} />
                                                {check.status === 'cleared' && check.cleared_at && (
                                                    <div className="text-xs text-muted-foreground">
                                                        وصول: {formatJalali(check.cleared_at)}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {check.invoice_number || '-'}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                {check.status === 'pending' && (
                                                    <>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="وصول چک"
                                                            aria-label="وصول چک"
                                                            onClick={() => openAction(check, 'clear')}
                                                            className="text-green-600"
                                                        >
                                                            <CheckCircle2 className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="ثبت چک برگشتی"
                                                            aria-label="ثبت چک برگشتی"
                                                            onClick={() => openAction(check, 'bounce')}
                                                            className="text-destructive"
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="ویرایش چک"
                                                            aria-label="ویرایش چک"
                                                            onClick={() => openEdit(check)}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    </>
                                                )}
                                                {check.status === 'bounced' && (
                                                    <>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="بازگردانی به در انتظار وصول"
                                                            aria-label="بازگردانی به در انتظار وصول"
                                                            onClick={() => openAction(check, 'pending')}
                                                        >
                                                            <RotateCcw className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="وصول چک"
                                                            aria-label="وصول چک"
                                                            onClick={() => openAction(check, 'clear')}
                                                            className="text-green-600"
                                                        >
                                                            <CheckCircle2 className="h-4 w-4" />
                                                        </Button>
                                                    </>
                                                )}
                                                {check.status !== 'cleared' && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title="حذف چک"
                                                        aria-label="حذف چک"
                                                        onClick={() => openAction(check, 'delete')}
                                                        className="text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">
                        نمایش {formatNumber(fromItem)} تا {formatNumber(toItem)} از {formatNumber(total)}{' '}
                        چک
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                        >
                            <ChevronRight className="ml-1 h-4 w-4" />
                            قبلی
                        </Button>
                        <span className="text-muted-foreground">
                            صفحه {formatNumber(page)} از {formatNumber(totalPages)}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages}
                            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                        >
                            بعدی
                            <ChevronLeft className="mr-1 h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {showForm && (
                <CheckFormDialog
                    check={editingCheck}
                    onClose={() => {
                        setShowForm(false)
                        setEditingCheck(null)
                        reload()
                    }}
                />
            )}

            <AlertDialog open={Boolean(actionCheck && pendingAction)} onOpenChange={(open) => !open && closeAction()}>
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {pendingAction ? actionTitles[pendingAction] : ''}
                        </AlertDialogTitle>
                        <AlertDialogDescription>{actionDescription}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmAction}
                            className={
                                pendingAction === 'delete' || pendingAction === 'bounce'
                                    ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                                    : undefined
                            }
                        >
                            تأیید
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
