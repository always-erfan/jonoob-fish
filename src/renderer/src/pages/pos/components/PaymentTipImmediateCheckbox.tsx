import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

interface PaymentTipImmediateCheckboxProps {
    checked: boolean
    onCheckedChange: (checked: boolean) => void
}

export function PaymentTipImmediateCheckbox({
    checked,
    onCheckedChange,
}: PaymentTipImmediateCheckboxProps) {
    return (
        <div className="flex items-start gap-2">
            <Checkbox
                id="tip-paid-immediately"
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
            />
            <div className="space-y-0.5">
                <Label
                    htmlFor="tip-paid-immediately"
                    className="cursor-pointer text-xs font-medium"
                >
                    انعام در همین شیفت به کارمند پرداخت می‌شود
                </Label>
                <p className="text-[11px] text-muted-foreground">
                    اگر تیک نخورد، انعام در آورده‌های شیفت ثبت و تا زمان
                    پرداخت به عنوان بدهی انعام نگهداری می‌شود.
                </p>
            </div>
        </div>
    )
}
