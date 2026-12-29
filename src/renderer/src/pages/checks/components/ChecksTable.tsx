import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice } from '@/libs/format'
import { formatJalali } from '@/libs/jalali'
import { CheckCircle2, Edit, RotateCcw, Trash2, XCircle } from 'lucide-react'
import type { Check } from 'src/shared/types'
import type { PendingAction } from '../checkUtils'
import { CheckStatusBadge } from './CheckStatusBadge'

interface CheckRowProps {
    check: Check
    onAction: (check: Check, action: PendingAction) => void
    onEdit: (check: Check) => void
}

function ActionButton({ title, className, onClick, children }: { title: string; className?: string; onClick: () => void; children: React.ReactNode }) {
    return <Button variant="ghost" size="icon" title={title} aria-label={title} onClick={onClick} className={className}>{children}</Button>
}

function CheckActions({ check, onAction, onEdit }: CheckRowProps) {
    return (
        <div className="flex items-center gap-1">
            {check.status === 'pending' && (
                <>
                    <ActionButton title="وصول چک" className="text-green-600" onClick={() => onAction(check, 'clear')}><CheckCircle2 className="h-4 w-4" /></ActionButton>
                    <ActionButton title="ثبت چک برگشتی" className="text-destructive" onClick={() => onAction(check, 'bounce')}><XCircle className="h-4 w-4" /></ActionButton>
                    <ActionButton title="ویرایش چک" onClick={() => onEdit(check)}><Edit className="h-4 w-4" /></ActionButton>
                </>
            )}
            {check.status === 'bounced' && (
                <>
                    <ActionButton title="بازگردانی به در انتظار وصول" onClick={() => onAction(check, 'pending')}><RotateCcw className="h-4 w-4" /></ActionButton>
                    <ActionButton title="وصول چک" className="text-green-600" onClick={() => onAction(check, 'clear')}><CheckCircle2 className="h-4 w-4" /></ActionButton>
                </>
            )}
            {check.status !== 'cleared' && (
                <ActionButton title="حذف چک" className="text-destructive" onClick={() => onAction(check, 'delete')}><Trash2 className="h-4 w-4" /></ActionButton>
            )}
        </div>
    )
}

export function ChecksTable({ checks, isLoading, onAction, onEdit }: { checks: Check[]; isLoading: boolean; onAction: CheckRowProps['onAction']; onEdit: CheckRowProps['onEdit'] }) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>شماره چک / بانک</TableHead><TableHead>مشتری</TableHead><TableHead>مبلغ</TableHead><TableHead>تاریخ ثبت</TableHead><TableHead>تاریخ سررسید</TableHead><TableHead>وضعیت</TableHead><TableHead>فاکتور</TableHead><TableHead className="w-[160px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={8} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : checks.length === 0 ? (
                        <TableRow><TableCell colSpan={8} className="py-8 text-center">چکی یافت نشد</TableCell></TableRow>
                    ) : checks.map((check) => (
                        <TableRow key={check.id} dir="rtl">
                            <TableCell><div className="font-mono text-sm">{check.check_number}</div><div className="text-xs text-muted-foreground">{check.bank_name || 'بانک ثبت نشده'}</div></TableCell>
                            <TableCell><div className="font-medium">{check.customer_name || '-'}</div><div className="text-xs text-muted-foreground">{check.customer_phone || '-'}</div></TableCell>
                            <TableCell className="font-bold">{formatPrice(check.amount)} تومان</TableCell>
                            <TableCell className="font-mono text-sm">{formatJalali(check.registered_date)}</TableCell>
                            <TableCell className="font-mono text-sm">{formatJalali(check.due_date)}</TableCell>
                            <TableCell><div className="space-y-1"><CheckStatusBadge status={check.status} />{check.status === 'cleared' && check.cleared_at && <div className="text-xs text-muted-foreground">وصول: {formatJalali(check.cleared_at)}</div>}</div></TableCell>
                            <TableCell className="font-mono text-xs">{check.invoice_number || '-'}</TableCell>
                            <TableCell><CheckActions check={check} onAction={onAction} onEdit={onEdit} /></TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
