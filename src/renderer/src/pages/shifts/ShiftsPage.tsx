import { useState, useEffect } from 'react'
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
import { OpenShiftForm } from './OpenShiftForm'
import { CloseShiftForm } from './CloseShiftForm'
import { useShiftStore } from '@/stores/shiftStore'
import { logger } from '@/utils/logger'
import { Clock, DollarSign, Plus, Lock } from 'lucide-react'
import type { Shift } from 'src/shared/types'

export function ShiftsPage() {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [shifts, setShifts] = useState<Shift[]>([])
    const [showOpenForm, setShowOpenForm] = useState(false)
    const [showCloseForm, setShowCloseForm] = useState(false)

    useEffect(() => {
        loadCurrentShift()
        loadShifts()
    }, [loadCurrentShift])

    const loadShifts = async () => {
        try {
            const result = await window.api.shifts.getAll()
            if (result.success && result.data) {
                setShifts(result.data)
            }
        } catch (error) {
            logger.error('Failed to load shifts', error)
        }
    }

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
                <h2 className="text-xl font-semibold">تاریخچه شیفت‌ها</h2>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>نوع شیفت</TableHead>
                                <TableHead>زمان شروع</TableHead>
                                <TableHead>زمان پایان</TableHead>
                                <TableHead>موجودی اولیه</TableHead>
                                <TableHead>موجودی نهایی</TableHead>
                                <TableHead>اختلاف</TableHead>
                                <TableHead>وضعیت</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {shifts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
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
                                        </TableRow>
                                    )
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {showOpenForm && <OpenShiftForm onClose={handleFormClose} />}
            {showCloseForm && currentShift && (
                <CloseShiftForm shift={currentShift} onClose={handleFormClose} />
            )}
        </div>
    )
}