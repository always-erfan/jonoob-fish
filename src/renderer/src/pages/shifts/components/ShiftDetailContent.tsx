import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatNumber } from '@/libs/format'
import type { Shift, ShiftDetail } from 'src/shared/types'
import { formatPriceOrDash, getCashDifference } from '../helpers'
import { ShiftSummaryStats } from './ShiftSummaryStats'
import { ShiftSummaryTab } from './ShiftSummaryTab'
import { InvoicesTab } from './InvoicesTab'
import { ExpensesTab } from './ExpensesTab'
import { ActivityTab } from './ActivityTab'

interface ShiftDetailContentProps {
    detail: ShiftDetail
    shift: Shift
    expandedInvoiceId: number | null
    onToggleInvoice: (invoiceId: number) => void
}

function ShiftMeta({ shift, detail }: { shift: Shift; detail: ShiftDetail }) {
    const report = detail.report
    return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant={shift.status === 'open' ? 'default' : 'secondary'}>
                {shift.status === 'open' ? 'باز' : 'بسته'}
            </Badge>
            <span className="text-muted-foreground">
                کاربر: {report?.user_name ?? 'نامشخص'}
            </span>
            <span className="text-muted-foreground">
                موجودی اولیه: {formatPriceOrDash(shift.opening_cash)} تومان
            </span>
            {shift.expected_cash !== null && shift.expected_cash !== undefined && (
                <span className="text-muted-foreground">
                    موجودی مورد انتظار: {formatPriceOrDash(shift.expected_cash)} تومان
                </span>
            )}
        </div>
    )
}

export function ShiftDetailContent({
    detail,
    shift,
    expandedInvoiceId,
    onToggleInvoice,
}: ShiftDetailContentProps) {
    const report = detail.report
    const difference = getCashDifference(shift)

    return (
        <div className="space-y-4">
            <ShiftMeta shift={shift} detail={detail} />
            <ShiftSummaryStats shift={shift} report={report} difference={difference} />
            <Tabs defaultValue="summary">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="summary">خلاصه</TabsTrigger>
                    <TabsTrigger value="invoices">
                        فاکتورها ({formatNumber(detail.invoices.length)})
                    </TabsTrigger>
                    <TabsTrigger value="expenses">
                        هزینه‌ها ({formatNumber(detail.expenses.length)})
                    </TabsTrigger>
                    <TabsTrigger value="activity">
                        رویدادها ({formatNumber(detail.activity_logs.length)})
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="summary">
                    <ShiftSummaryTab shift={shift} report={report} />
                </TabsContent>
                <TabsContent value="invoices">
                    <InvoicesTab
                        invoices={detail.invoices}
                        expandedInvoiceId={expandedInvoiceId}
                        onToggleInvoice={onToggleInvoice}
                    />
                </TabsContent>
                <TabsContent value="expenses">
                    <ExpensesTab expenses={detail.expenses} report={report} />
                </TabsContent>
                <TabsContent value="activity">
                    <ActivityTab logs={detail.activity_logs} />
                </TabsContent>
            </Tabs>
        </div>
    )
}
