import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'

interface QuickTipPanelProps {
    tipEmployee: string
    onTipEmployeeChange: (value: string) => void
    tipAmount: number
    onTipAmountChange: (value: number) => void
    tipPaidImmediately: boolean
    onTipPaidImmediatelyChange: (value: boolean) => void
}

export function QuickTipPanel(props: QuickTipPanelProps) {
    return (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-2.5">
            <div className="min-w-[130px] flex-1 space-y-1">
                <Label htmlFor="quick-tip-employee" className="text-[10px] text-muted-foreground">
                    نام کارمند
                </Label>
                <Input
                    id="quick-tip-employee"
                    value={props.tipEmployee}
                    onChange={(event) => props.onTipEmployeeChange(event.target.value)}
                    placeholder="مثلاً علی"
                    className="h-8 rounded-lg text-xs"
                />
            </div>
            <div className="min-w-[120px] flex-1 space-y-1">
                <Label htmlFor="quick-tip-amount" className="text-[10px] text-muted-foreground">
                    مبلغ انعام (تومان) - جدا از فاکتور
                </Label>
                <Input
                    id="quick-tip-amount"
                    type="number"
                    min={0}
                    value={props.tipAmount || ''}
                    onChange={(event) => props.onTipAmountChange(Number(event.target.value))}
                    placeholder="۰"
                    className="h-8 rounded-lg text-xs"
                />
            </div>
            <div className="flex min-w-[180px] flex-1 items-center gap-2 pb-1">
                <Checkbox
                    id="quick-tip-paid"
                    checked={props.tipPaidImmediately}
                    onCheckedChange={(checked) => props.onTipPaidImmediatelyChange(checked === true)}
                />
                <Label htmlFor="quick-tip-paid" className="cursor-pointer text-[11px] leading-tight">
                    پرداخت انعام در همین شیفت
                    <span className="block text-[10px] font-normal text-muted-foreground">
                        در غیر این صورت در آورده‌ها ثبت و بعداً پرداخت می‌شود
                    </span>
                </Label>
            </div>
        </div>
    )
}
