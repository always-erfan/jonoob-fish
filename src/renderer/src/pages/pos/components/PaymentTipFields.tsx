import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import type { BankCard } from 'src/shared/types'
import { BankCardsSelect } from './BankCardsSelect'

interface PaymentTipMethodFieldProps {
    tipMethod: 'cash' | 'card'
    onTipMethodChange: (value: 'cash' | 'card') => void
    disabled: boolean
}

function PaymentTipMethodField({
    tipMethod,
    onTipMethodChange,
    disabled,
}: PaymentTipMethodFieldProps) {
    return (
        <div className="space-y-1.5">
            <Label className="text-xs">روش دریافت انعام</Label>
            <Select
                value={tipMethod}
                onValueChange={(value) => onTipMethodChange(value as 'cash' | 'card')}
                disabled={disabled}
            >
                <SelectTrigger className="h-9">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="cash">نقدی</SelectItem>
                    <SelectItem value="card">کارت بانکی</SelectItem>
                </SelectContent>
            </Select>
        </div>
    )
}

interface PaymentTipFieldsProps {
    tipEmployee: string
    onTipEmployeeChange: (value: string) => void
    tipAmount: number
    onTipAmountChange: (value: number) => void
    tipMethod: 'cash' | 'card'
    onTipMethodChange: (value: 'cash' | 'card') => void
    tipBankCardId: number | null
    onTipBankCardIdChange: (value: number) => void
    bankCards: BankCard[]
}

export function PaymentTipFields({ bankCards, ...props }: PaymentTipFieldsProps) {
    return (
        <>
            <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="tip-employee" className="text-xs">
                        نام کارمند
                    </Label>
                    <Input
                        id="tip-employee"
                        value={props.tipEmployee}
                        onChange={(e) => props.onTipEmployeeChange(e.target.value)}
                        placeholder="مثلاً علی"
                        className="h-9"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="tip-amount" className="text-xs">
                        مبلغ انعام (تومان)
                    </Label>
                    <Input
                        id="tip-amount"
                        type="number"
                        min={0}
                        value={props.tipAmount || ''}
                        onChange={(e) => props.onTipAmountChange(Number(e.target.value))}
                        placeholder="۰"
                        className="h-9"
                    />
                </div>
                <PaymentTipMethodField
                    tipMethod={props.tipMethod}
                    onTipMethodChange={props.onTipMethodChange}
                    disabled={props.tipAmount <= 0}
                />
            </div>
            {props.tipAmount > 0 && props.tipMethod === 'card' && (
                <div className="space-y-1.5">
                    <Label className="text-xs">کارت بانکی برای انعام</Label>
                    <BankCardsSelect
                        bankCards={bankCards}
                        value={props.tipBankCardId}
                        onChange={props.onTipBankCardIdChange}
                    />
                </div>
            )}
        </>
    )
}
