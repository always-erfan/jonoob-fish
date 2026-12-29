import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatPrice } from '@/libs/format'
import type { SettleTipDialogController } from '../hooks/useSettleTipDialog'

interface SettleTipDialogProps {
    controller: SettleTipDialogController
}

export function SettleTipDialog({ controller }: SettleTipDialogProps) {
    const {
        settleEmployee,
        setSettleEmployee,
        settleAmount,
        setSettleAmount,
        settleNote,
        setSettleNote,
        isSettling,
        handleSettle,
    } = controller

    return (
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
    )
}
