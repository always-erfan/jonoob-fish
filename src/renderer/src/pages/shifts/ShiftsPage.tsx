import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { OpenShiftForm } from './OpenShiftForm'
import { CloseShiftForm } from './CloseShiftForm'
import { ShiftDetailDialog } from './ShiftDetailDialog'
import { useShiftStore } from '@/stores/shiftStore'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import {
    ArrowUpDown,
    ChevronDown,
    ChevronUp,
    Clock,
    DollarSign,
    Eye,
    Lock,
    Plus,
} from 'lucide-react'
import type { Shift, ShiftSortField, ShiftSortOrder } from 'src/shared/types'

interface SortableHeadProps {
    field: ShiftSortField
    label: string
    sortBy: ShiftSortField
    sortOrder: ShiftSortOrder
    onSort: (field: ShiftSortField) => void
}

function SortableHead({ field, label, sortBy, sortOrder, onSort }: SortableHeadProps) {
    const active = sortBy === field
    return (
        <TableHead aria-sort={active ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}>
            <button
                type="button"
                onClick={() => onSort(field)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-foreground"
            >
                {label}
                {active ? (
                    sortOrder === 'asc' ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                    )
                ) : (
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                )}
            </button>
        </TableHead>
    )
}

export function ShiftsPage() {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [shifts, setShifts] = useState<Shift[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sortBy, setSortBy] = useState<ShiftSortField>('start_time')
    const [sortOrder, setSortOrder] = useState<ShiftSortOrder>('desc')
    const [isLoadingShifts, setIsLoadingShifts] = useState(false)
    const [showOpenForm, setShowOpenForm] = useState(false)
    const [showCloseForm, setShowCloseForm] = useState(false)
    const [detailShiftId, setDetailShiftId] = useState<number | null>(null)

    const loadShifts = useCallback(async () => {
        setIsLoadingShifts(true)
        try {
            const result = await shiftService.list({ page, pageSize, sortBy, sortOrder })
            if (result) {
                setShifts(result.items)
                setTotal(result.total)
                if (page > result.totalPages) {
                    setPage(result.totalPages)
                }
            } else {
                setShifts([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load shifts', error)
            setShifts([])
            setTotal(0)
        } finally {
            setIsLoadingShifts(false)
        }
    }, [page, pageSize, sortBy, sortOrder])

    useEffect(() => {
        loadCurrentShift()
    }, [loadCurrentShift])

    useEffect(() => {
        loadShifts()
    }, [loadShifts])

    const handleOpenShift = () => {
        setShowOpenForm(true)
    }

    const handleCloseShift = () => {
        setShowCloseForm(true)
    }

    const handleFormClose = () => {
        setShowOpenForm(false)
        setShowCloseForm(false)
        loadCurrentShift()
        loadShifts()
    }

    const handleSort = (field: ShiftSortField) => {
        if (sortBy === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortBy(field)
            setSortOrder(field === 'type' || field === 'status' ? 'asc' : 'desc')
        }
        setPage(1)
    }

    const handlePageSizeChange = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)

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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">مدیریت شیفت</h1>
                    <p className="text-muted-foreground">باز و بستن شیفت‌های کاری</p>
                </div>
                {!currentShift && (
                    <Button onClick={handleOpenShift}>
                        <Plus className="ml-2 h-4 w-4" />
                        باز کردن شیفت جدید
                    </Button>
                )}
            </div>

            {/* Current Shift Status */}
            {currentShift ? (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <Clock className="h-5 w-5" />
                                    شیفت فعلی
                                </CardTitle>
                                <CardDescription>
                                    شیفت {currentShift.type === 'morning' ? 'صبح' : 'عصر'} - باز شده در{' '}
                                    {formatDateTime(currentShift.start_time)}
                                </CardDescription>
                            </div>
                            <Badge variant="default">باز</Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">موجودی اولیه:</span>
                                    <span className="font-bold">{formatPrice(currentShift.opening_cash)} تومان</span>
                                </div>
                            </div>
                            <Button variant="destructive" onClick={handleCloseShift}>
                                <Lock className="ml-2 h-4 w-4" />
                                بستن شیفت
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardContent className="py-8 text-center">
                        <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">هیچ شیفت بازی وجود ندارد</p>
                    </CardContent>
                </Card>
            )}

            {/* Shift History */}
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">تاریخچه شیفت‌ها</h2>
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
                                <SortableHead
                                    field="type"
                                    label="نوع شیفت"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="start_time"
                                    label="زمان شروع"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="end_time"
                                    label="زمان پایان"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="opening_cash"
                                    label="موجودی اولیه"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="closing_cash"
                                    label="موجودی نهایی"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="difference"
                                    label="اختلاف"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <SortableHead
                                    field="status"
                                    label="وضعیت"
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                />
                                <TableHead>عملیات</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingShifts ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8">
                                        در حال بارگذاری...
                                    </TableCell>
                                </TableRow>
                            ) : shifts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8">
                                        شیفتی ثبت نشده است
                                    </TableCell>
                                </TableRow>
                            ) : (
                                shifts.map((shift) => {
                                    const closingCash = shift.closing_cash ?? null
                                    const expectedCash = shift.expected_cash ?? null
                                    const difference =
                                        closingCash !== null && expectedCash !== null
                                            ? closingCash - expectedCash
                                            : null

                                    return (
                                        <TableRow key={shift.id}>
                                            <TableCell>
                                                {shift.type === 'morning' ? 'صبح' : 'عصر'}
                                            </TableCell>
                                            <TableCell>{formatDateTime(shift.start_time)}</TableCell>
                                            <TableCell>
                                                {shift.end_time ? formatDateTime(shift.end_time) : '-'}
                                            </TableCell>
                                            <TableCell>{formatPrice(shift.opening_cash)}</TableCell>
                                            <TableCell>
                                                {closingCash !== null ? formatPrice(closingCash) : '-'}
                                            </TableCell>
                                            <TableCell>
                                                {difference !== null ? (
                                                    <span
                                                        className={
                                                            difference < 0
                                                                ? 'text-destructive'
                                                                : difference > 0
                                                                    ? 'text-green-600'
                                                                    : ''
                                                        }
                                                    >
                                                        {formatPrice(difference)}
                                                    </span>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {shift.status === 'open' ? (
                                                    <Badge variant="default">باز</Badge>
                                                ) : (
                                                    <Badge variant="secondary">بسته</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setDetailShiftId(shift.id!)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    جزئیات
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            )}
                        </TableBody>
                    </Table>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                        <div className="text-sm text-muted-foreground">
                            نمایش {formatPrice(fromItem)} تا {formatPrice(toItem)} از {formatPrice(total)} شیفت
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(1)}
                                disabled={page <= 1 || isLoadingShifts}
                            >
                                اول
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                                disabled={page <= 1 || isLoadingShifts}
                            >
                                قبلی
                            </Button>
                            <span className="px-2 text-sm text-muted-foreground">
                                صفحه {formatPrice(page)} از {formatPrice(totalPages)}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                                disabled={page >= totalPages || isLoadingShifts}
                            >
                                بعدی
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(totalPages)}
                                disabled={page >= totalPages || isLoadingShifts}
                            >
                                آخر
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {showOpenForm && <OpenShiftForm onClose={handleFormClose} />}
            {showCloseForm && currentShift && (
                <CloseShiftForm shift={currentShift} onClose={handleFormClose} />
            )}
            {detailShiftId !== null && (
                <ShiftDetailDialog
                    shiftId={detailShiftId}
                    onClose={() => setDetailShiftId(null)}
                />
            )}
        </div>
    )
}
