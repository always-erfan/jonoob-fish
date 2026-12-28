import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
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
import { useShiftStore } from '@/stores/shiftStore'
import { tipService } from '@/services/tip.service'
import { bankCardService } from '@/services/bankCard.service'
import { logger } from '@/utils/logger'
import { toast } from 'sonner'
import {
    CheckCircle2,
    Clock,
    HandCoins,
    Plus,
    User,
    Wallet,
} from 'lucide-react'
import type { BankCard, TipEmployeeBalance, TipOverview } from 'src/shared/types'

const formatPrice = (value: number) => new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleString('fa-IR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    })
}

const methodLabels: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت بانکی',
}

const statusLabels: Record<string, string> = {
    unpaid: 'پرداخت‌نشده',
    partial: 'پرداخت جزئی',
    paid: 'پرداخت‌شده',
}

export function TipsPage() {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const [overview, setOverview] = useState<TipOverview | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [bankCards, setBankCards] = useState<BankCard[]>([])

    const [showCreate, setShowCreate] = useState(false)
    const [employeeName, setEmployeeName] = useState('')
    const [amount, setAmount] = useState('')
    const [method, setMethod] = useState<'cash' | 'card'>('cash')
    const [bankCardId, setBankCardId] = useState<string>('')
    const [note, setNote] = useState('')
    const [payImmediately, setPayImmediately] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const [settleEmployee, setSettleEmployee] = useState<TipEmployeeBalance | null>(null)
    const [settleAmount, setSettleAmount] = useState('')
    const [settleNote, setSettleNote] = useState('')
    const [isSettling, setIsSettling] = useState(false)

    useEffect(() => {
        loadCurrentShift()
    }, [loadCurrentShift])

    useEffect(() => {
        loadOverview()
    }, [currentShift?.id])

    const loadOverview = async () => {
        setIsLoading(true)
        try {
            const data = await tipService.getOverview(currentShift?.id)
            if (data) setOverview(data)
        } catch (error) {
            logger.error('Failed to load tips overview', error)
        } finally {
            setIsLoading(false)
        }
    }

    const openCreateDialog = async () => {
        if (!currentShift) {
            toast.error('برای ثبت انعام ابتدا شیفت را باز کنید')
            return
        }
        const cards = await bankCardService.getAllActive()
        setBankCards(cards)
        setEmployeeName('')
        setAmount('')
        setMethod('cash')
        setBankCardId('')
        setNote('')
        setPayImmediately(false)
        setShowCreate(true)
    }

    const handleCreate = async (event: FormEvent) => {
        event.preventDefault()
        if (!currentShift) return
        const numericAmount = Number(amount)
        if (!employeeName.trim()) {
            toast.error('نام کارمند را وارد کنید')
            return
        }
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error('مبلغ انعام باید بیشتر از صفر باشد')
            return
        }
        if (method === 'card' && !bankCardId) {
            toast.error('کارت بانکی را انتخاب کنید')
            return
        }

        setIsSaving(true)
        try {
            const success = await tipService.create({
                shift_id: currentShift.id!,
                employee_name: employeeName.trim(),
                amount: numericAmount,
                method,
                bank_card_id: method === 'card' ? Number(bankCardId) : null,
                note: note.trim() || null,
                pay_immediately: payImmediately,
            })
            if (success) {
                setShowCreate(false)
                await loadOverview()
            }
        } finally {
            setIsSaving(false)
        }
    }

    const openSettleDialog = (employee: TipEmployeeBalance) => {
        if (!currentShift) {
            toast.error('برای پرداخت انعام ابتدا شیفت را باز کنید')
            return
        }
        setSettleEmployee(employee)
        setSettleAmount(String(employee.remaining_amount))
        setSettleNote('')
    }

    const handleSettle = async (event: FormEvent) => {
        event.preventDefault()
        if (!settleEmployee) return
        const numericAmount = Number(settleAmount)
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error('مبلغ پرداخت باید بیشتر از صفر باشد')
            return
        }
        if (numericAmount > settleEmployee.remaining_amount + 0.001) {
            toast.error('مبلغ پرداخت بیشتر از مانده انعام این کارمند است')
            return
        }

        setIsSettling(true)
        try {
            const success = await tipService.settle({
                employee_name: settleEmployee.employee_name,
                amount: numericAmount,
                note: settleNote.trim() || null,
            })
            if (success) {
                setSettleEmployee(null)
                await loadOverview()
            }
        } finally {
            setIsSettling(false)
        }
    }

    const currentSummary = overview?.current_shift ?? null
    const employees = overview?.employees ?? []

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold">انعام کارکنان</h1>
                    <p className="text-muted-foreground">
                        ثبت انعام دریافتی، پیگیری بدهی انعام و پرداخت به کارکنان
                    </p>
                </div>
                <Button onClick={openCreateDialog} disabled={!currentShift}>
                    <Plus className="ml-2 h-4 w-4" />
                    ثبت انعام جدید
                </Button>
            </div>

            {!currentShift && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                    هیچ شیفت بازی وجود ندارد. برای ثبت انعام جدید یا پرداخت انعام به کارکنان، ابتدا
                    از صفحه مدیریت شیفت، شیفت را باز کنید.
                </div>
            )}

            <div className="grid gap-3 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Wallet className="h-4 w-4" />
                            مجموع بدهی انعام پرداخت‌نشده
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-destructive">
                            {formatPrice(overview?.outstanding_total ?? 0)} تومان
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            باید در شیفت‌های بعدی به کارکنان پرداخت شود
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
                            <HandCoins className="h-4 w-4" />
                            انعام دریافتی شیفت فعلی
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-green-600">
                            {formatPrice(currentSummary?.collected_total ?? 0)} تومان
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            نقدی: {formatPrice(currentSummary?.collected_cash ?? 0)} • کارتی:{' '}
                            {formatPrice(currentSummary?.collected_card ?? 0)}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-4 w-4" />
                            پرداخت‌شده در شیفت فعلی
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">
                            {formatPrice(currentSummary?.paid_total ?? 0)} تومان
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            از انعام قبل: {formatPrice(currentSummary?.paid_from_previous ?? 0)}{' '}
                            تومان
                        </p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <User className="h-5 w-5" />
                        مانده انعام کارکنان
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="data-table-shell">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>نام کارمند</TableHead>
                                    <TableHead>جمع انعام</TableHead>
                                    <TableHead>پرداخت‌شده</TableHead>
                                    <TableHead>مانده قابل پرداخت</TableHead>
                                    <TableHead>تعداد پرداخت‌نشده</TableHead>
                                    <TableHead>قدیمی‌ترین مورد</TableHead>
                                    <TableHead>عملیات</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8">
                                            در حال بارگذاری...
                                        </TableCell>
                                    </TableRow>
                                ) : employees.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8">
                                            بدهی انعام پرداخت‌نشده‌ای وجود ندارد
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    employees.map((employee) => (
                                        <TableRow key={employee.employee_name}>
                                            <TableCell className="font-medium">
                                                {employee.employee_name}
                                            </TableCell>
                                            <TableCell>{formatPrice(employee.total_amount)}</TableCell>
                                            <TableCell>{formatPrice(employee.paid_amount)}</TableCell>
                                            <TableCell className="font-bold text-destructive">
                                                {formatPrice(employee.remaining_amount)} تومان
                                            </TableCell>
                                            <TableCell>
                                                {new Intl.NumberFormat('fa-IR').format(
                                                    employee.unpaid_count
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {formatDateTime(employee.oldest_created_at)}
                                            </TableCell>
                                            <TableCell>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={!currentShift}
                                                    onClick={() => openSettleDialog(employee)}
                                                >
                                                    <CheckCircle2 className="ml-1.5 h-4 w-4" />
                                                    پرداخت انعام
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Clock className="h-5 w-5" />
                            انعام‌های ثبت‌شده
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="data-table-shell">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>زمان</TableHead>
                                        <TableHead>کارمند</TableHead>
                                        <TableHead>فاکتور</TableHead>
                                        <TableHead>مبلغ</TableHead>
                                        <TableHead>روش</TableHead>
                                        <TableHead>مانده</TableHead>
                                        <TableHead>وضعیت</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(overview?.tips ?? []).length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-8">
                                                هنوز انعامی ثبت نشده است
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        (overview?.tips ?? []).map((tip) => (
                                            <TableRow key={tip.id}>
                                                <TableCell className="text-xs">
                                                    {formatDateTime(tip.created_at)}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {tip.employee_name}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    {tip.invoice_number ?? '-'}
                                                </TableCell>
                                                <TableCell>{formatPrice(tip.amount)}</TableCell>
                                                <TableCell className="text-xs">
                                                    {methodLabels[tip.method] ?? tip.method}
                                                    {tip.method === 'card' && tip.bank_name
                                                        ? ` (${tip.bank_name})`
                                                        : ''}
                                                </TableCell>
                                                <TableCell>
                                                    {formatPrice(tip.remaining_amount ?? 0)}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant={
                                                            tip.status === 'paid'
                                                                ? 'secondary'
                                                                : tip.status === 'partial'
                                                                  ? 'outline'
                                                                  : 'default'
                                                        }
                                                    >
                                                        {statusLabels[tip.status ?? 'unpaid'] ??
                                                            tip.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <HandCoins className="h-5 w-5" />
                            سابقه پرداخت انعام
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="data-table-shell">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>زمان</TableHead>
                                        <TableHead>کارمند</TableHead>
                                        <TableHead>مبلغ</TableHead>
                                        <TableHead>منبع</TableHead>
                                        <TableHead>توضیحات</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(overview?.payouts ?? []).length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-8">
                                                هنوز پرداخت انعامی ثبت نشده است
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        (overview?.payouts ?? []).map((payout) => (
                                            <TableRow key={payout.id}>
                                                <TableCell className="text-xs">
                                                    {formatDateTime(payout.created_at)}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {payout.employee_name}
                                                </TableCell>
                                                <TableCell>
                                                    {formatPrice(payout.amount)} تومان
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    {payout.tip_shift_id !== payout.shift_id ? (
                                                        <span className="text-amber-700">
                                                            نسیه از انعام قبل
                                                        </span>
                                                    ) : (
                                                        'انعام همین شیفت'
                                                    )}
                                                    {payout.invoice_number
                                                        ? ` • ${payout.invoice_number}`
                                                        : ''}
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {payout.note || '-'}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Create Tip Dialog */}
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>ثبت انعام جدید</DialogTitle>
                        <DialogDescription>
                            انعام دریافتی از مشتری را ثبت کنید؛ مبلغ انعام جدا از مبلغ فاکتور است.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="tip-employee-name">نام کارمند</Label>
                            <Input
                                id="tip-employee-name"
                                value={employeeName}
                                onChange={(e) => setEmployeeName(e.target.value)}
                                autoFocus
                                disabled={isSaving}
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="tip-amount">مبلغ (تومان)</Label>
                                <Input
                                    id="tip-amount"
                                    type="number"
                                    min={0}
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>روش دریافت</Label>
                                <Select
                                    value={method}
                                    onValueChange={(value) => setMethod(value as 'cash' | 'card')}
                                    disabled={isSaving}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">نقدی</SelectItem>
                                        <SelectItem value="card">کارت بانکی</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        {method === 'card' && (
                            <div className="space-y-2">
                                <Label>کارت بانکی</Label>
                                <Select
                                    value={bankCardId}
                                    onValueChange={setBankCardId}
                                    disabled={isSaving}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="انتخاب کارت" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {bankCards.map((card) => (
                                            <SelectItem key={card.id} value={String(card.id)}>
                                                {card.bank_name} - {card.card_number.slice(-4)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="tip-note">توضیحات (اختیاری)</Label>
                            <Input
                                id="tip-note"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                disabled={isSaving}
                            />
                        </div>
                        <div className="flex items-start gap-2 rounded-lg border p-3">
                            <Checkbox
                                id="tip-pay-now"
                                checked={payImmediately}
                                onCheckedChange={(checked) => setPayImmediately(checked === true)}
                                disabled={isSaving}
                            />
                            <div>
                                <Label
                                    htmlFor="tip-pay-now"
                                    className="cursor-pointer text-sm font-medium"
                                >
                                    پرداخت انعام در همین شیفت
                                </Label>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    در غیر این صورت در آورده‌های شیفت ثبت و به عنوان بدهی انعام
                                    نگهداری می‌شود.
                                </p>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCreate(false)}
                                disabled={isSaving}
                            >
                                انصراف
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving ? 'در حال ثبت...' : 'ثبت انعام'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Settle Tip Dialog */}
            <Dialog
                open={Boolean(settleEmployee)}
                onOpenChange={(open) => !open && setSettleEmployee(null)}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>پرداخت انعام به کارمند</DialogTitle>
                        <DialogDescription>
                            {settleEmployee
                                ? `مانده انعام ${settleEmployee.employee_name}: ${formatPrice(
                                      settleEmployee.remaining_amount
                                  )} تومان`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSettle} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="settle-amount">مبلغ پرداخت (تومان)</Label>
                            <Input
                                id="settle-amount"
                                type="number"
                                min={0}
                                max={settleEmployee?.remaining_amount}
                                value={settleAmount}
                                onChange={(e) => setSettleAmount(e.target.value)}
                                autoFocus
                                disabled={isSettling}
                            />
                            <p className="text-xs text-muted-foreground">
                                این مبلغ به عنوان کسر انعام در گزارش شیفت فعلی لحاظ می‌شود؛
                                انعام‌های مربوط به شیفت‌های قبل با عنوان «نسیه از انعام قبل» ثبت
                                می‌شوند.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="settle-note">توضیحات (اختیاری)</Label>
                            <Input
                                id="settle-note"
                                value={settleNote}
                                onChange={(e) => setSettleNote(e.target.value)}
                                disabled={isSettling}
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSettleEmployee(null)}
                                disabled={isSettling}
                            >
                                انصراف
                            </Button>
                            <Button type="submit" disabled={isSettling}>
                                {isSettling ? 'در حال ثبت...' : 'ثبت پرداخت'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
