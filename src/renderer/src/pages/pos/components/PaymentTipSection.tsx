import { Label } from '@/components/ui/label'
import type { BankCard } from 'src/shared/types'
import { PaymentTipFields } from './PaymentTipFields'
import { PaymentTipImmediateCheckbox } from './PaymentTipImmediateCheckbox'

interface PaymentTipSectionProps {
    tipEmployee: string
    onTipEmployeeChange: (value: string) => void
    tipAmount: number
    onTipAmountChange: (value: number) => void
    tipMethod: 'cash' | 'card'
    onTipMethodChange: (value: 'cash' | 'card') => void
    tipBankCardId: number | null
    onTipBankCardIdChange: (value: number) => void
    tipPaidImmediately: boolean
    onTipPaidImmediatelyChange: (value: boolean) => void
    bankCards: BankCard[]
}

export function PaymentTipSection(props: PaymentTipSectionProps) {
    return (
        <div className="space-y-3 rounded-lg border border-dashed border-amber-300 bg-amber-50/40 p-3">
            <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">انعام کارکنان (اختیاری)</Label>
                <span className="text-[11px] text-muted-foreground">
                    مبلغ انعام جدا از مبلغ فاکتور دریافت می‌شود
                </span>
            </div>
            <PaymentTipFields
                tipEmployee={props.tipEmployee}
                onTipEmployeeChange={props.onTipEmployeeChange}
                tipAmount={props.tipAmount}
                onTipAmountChange={props.onTipAmountChange}
                tipMethod={props.tipMethod}
                onTipMethodChange={props.onTipMethodChange}
                tipBankCardId={props.tipBankCardId}
                onTipBankCardIdChange={props.onTipBankCardIdChange}
                bankCards={props.bankCards}
            />
            {props.tipAmount > 0 && (
                <PaymentTipImmediateCheckbox
                    checked={props.tipPaidImmediately}
                    onCheckedChange={props.onTipPaidImmediatelyChange}
                />
            )}
        </div>
    )
}
