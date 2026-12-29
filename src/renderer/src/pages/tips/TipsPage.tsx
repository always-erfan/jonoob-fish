import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { TipsProvider, useTips } from './context/TipsContext'
import { useTipCreateDialog } from './hooks/useTipCreateDialog'
import { useSettleTipDialog } from './hooks/useSettleTipDialog'
import { TipSummaryCards } from './components/TipSummaryCards'
import { EmployeesBalanceCard } from './components/EmployeesBalanceCard'
import { TipsListCard } from './components/TipsListCard'
import { PayoutsCard } from './components/PayoutsCard'
import { CreateTipDialog } from './components/CreateTipDialog'
import { SettleTipDialog } from './components/SettleTipDialog'

function TipsPageContent() {
    const { currentShift } = useTips()
    const createController = useTipCreateDialog()
    const settleController = useSettleTipDialog()

    return (
        <div className="space-y-6">
            <PageHeader
                title="انعام کارکنان"
                description="ثبت انعام دریافتی، پیگیری بدهی انعام و پرداخت به کارکنان"
                actions={
                    <Button
                        onClick={createController.openCreateDialog}
                        disabled={!currentShift}
                    >
                        <Plus className="ml-2 h-4 w-4" />
                        ثبت انعام جدید
                    </Button>
                }
            />

            {!currentShift && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                    هیچ شیفت بازی وجود ندارد. برای ثبت انعام جدید یا پرداخت انعام به کارکنان، ابتدا
                    از صفحه مدیریت شیفت، شیفت را باز کنید.
                </div>
            )}

            <TipSummaryCards />
            <EmployeesBalanceCard onSettle={settleController.openSettleDialog} />

            <div className="grid gap-6 xl:grid-cols-2">
                <TipsListCard />
                <PayoutsCard />
            </div>

            <CreateTipDialog controller={createController} />
            <SettleTipDialog controller={settleController} />
        </div>
    )
}

export function TipsPage() {
    return (
        <TipsProvider>
            <TipsPageContent />
        </TipsProvider>
    )
}
