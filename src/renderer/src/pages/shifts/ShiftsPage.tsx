import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { Plus } from 'lucide-react'
import { OpenShiftForm } from './OpenShiftForm'
import { CloseShiftForm } from './CloseShiftForm'
import { ShiftDetailDialog } from './ShiftDetailDialog'
import { useShiftStore } from '@/stores/shiftStore'
import { useShiftsList } from './useShiftsList'
import { CurrentShiftCard } from './components/CurrentShiftCard'
import { ShiftsHistorySection } from './components/ShiftsHistorySection'

export function ShiftsPage() {
    const { currentShift, loadCurrentShift } = useShiftStore()
    const list = useShiftsList()
    const [showOpenForm, setShowOpenForm] = useState(false)
    const [showCloseForm, setShowCloseForm] = useState(false)
    const [detailShiftId, setDetailShiftId] = useState<number | null>(null)

    useEffect(() => {
        loadCurrentShift()
    }, [loadCurrentShift])

    const handleFormClose = () => {
        setShowOpenForm(false)
        setShowCloseForm(false)
        loadCurrentShift()
        list.loadShifts()
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="مدیریت شیفت"
                description="باز و بستن شیفت‌های کاری"
                actions={
                    !currentShift && (
                        <Button onClick={() => setShowOpenForm(true)}>
                            <Plus className="ml-2 h-4 w-4" />
                            باز کردن شیفت جدید
                        </Button>
                    )
                }
            />

            <CurrentShiftCard
                currentShift={currentShift}
                onCloseShift={() => setShowCloseForm(true)}
            />

            <ShiftsHistorySection
                shifts={list.shifts}
                isLoading={list.isLoadingShifts}
                page={list.page}
                pageSize={list.pageSize}
                total={list.total}
                totalPages={list.totalPages}
                fromItem={list.fromItem}
                toItem={list.toItem}
                sortBy={list.sortBy}
                sortOrder={list.sortOrder}
                onSort={list.handleSort}
                onPageSizeChange={list.handlePageSizeChange}
                onPageChange={list.setPage}
                onViewDetails={setDetailShiftId}
            />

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
