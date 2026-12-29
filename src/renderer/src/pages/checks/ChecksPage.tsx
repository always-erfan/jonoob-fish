import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { formatNumber } from '@/libs/format'
import { FileCheck2, Plus } from 'lucide-react'
import type { Check } from 'src/shared/types'
import { CheckFormDialog } from './CheckFormDialog'
import { useChecksData } from './hooks/useChecksData'
import { useCheckActions } from './hooks/useCheckActions'
import { checkActionTitles, getCheckActionDescription } from './checkUtils'
import { ChecksSummaryCards } from './components/ChecksSummaryCards'
import { CheckFilters } from './components/CheckFilters'
import { ChecksTable } from './components/ChecksTable'
import { ChecksPagination } from './components/ChecksPagination'

export function ChecksPage() {
    const data = useChecksData()
    const actions = useCheckActions(data.reload)
    const [showForm, setShowForm] = useState(false)
    const [editingCheck, setEditingCheck] = useState<Check | null>(null)
    const openCreate = () => { setEditingCheck(null); setShowForm(true) }
    const openEdit = (check: Check) => { setEditingCheck(check); setShowForm(true) }
    const closeForm = () => { setShowForm(false); setEditingCheck(null); data.reload() }
    const destructive = actions.pendingAction === 'delete' || actions.pendingAction === 'bounce'
    return (
        <div className="space-y-6">
            <PageHeader title="لیست چک‌ها" description="مدیریت چک‌های دریافتی، ثبت وصول و پیگیری چک‌های برگشتی" icon={<FileCheck2 className="h-5 w-5" />}
                actions={<Button onClick={openCreate}><Plus className="ml-2 h-4 w-4" />ثبت چک جدید</Button>} />
            <ChecksSummaryCards summary={data.summary} />
            <CheckFilters
                searchQuery={data.searchQuery} onSearchChange={data.changeSearch}
                startDate={data.startDate} onStartDateChange={data.changeStartDate}
                endDate={data.endDate} onEndDateChange={data.changeEndDate}
                statusFilter={data.statusFilter} onStatusChange={data.changeStatus}
                hasActiveFilters={data.hasActiveFilters} onClear={data.clearFilters}
            />
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">لیست چک‌ها<span className="mr-2 text-sm font-normal text-muted-foreground">({formatNumber(data.total)} چک)</span></h2>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">تعداد در صفحه:</span>
                        <Select value={String(data.pageSize)} onValueChange={data.changePageSize}>
                            <SelectTrigger className="h-9 w-[88px]"><SelectValue /></SelectTrigger>
                            <SelectContent>{[10, 20, 50].map((size) => <SelectItem key={size} value={String(size)}>{formatNumber(size)}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>
                <ChecksTable checks={data.checks} isLoading={data.isLoading} onAction={actions.openAction} onEdit={openEdit} />
                <ChecksPagination fromItem={data.fromItem} toItem={data.toItem} total={data.total} page={data.page} totalPages={data.totalPages} onPageChange={data.setPage} />
            </div>
            {showForm && <CheckFormDialog check={editingCheck} onClose={closeForm} />}
            <ConfirmDialog
                open={Boolean(actions.actionCheck && actions.pendingAction)}
                onOpenChange={(open) => !open && actions.closeAction()}
                title={actions.pendingAction ? checkActionTitles[actions.pendingAction] : ''}
                description={getCheckActionDescription(actions.actionCheck, actions.pendingAction)}
                confirmLabel="تأیید"
                destructive={destructive}
                onConfirm={actions.confirmAction}
            />
        </div>
    )
}
