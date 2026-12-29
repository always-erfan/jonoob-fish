import { Checkbox } from '@/components/ui/checkbox'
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
import type { TipCreateDialogController } from '../hooks/useTipCreateDialog'

export function CreateTipFields({ controller }: { controller: TipCreateDialogController }) {
    const c = controller
    return (
        <>
            <div className="space-y-2">
                <Label htmlFor="tip-employee-name">نام کارمند</Label>
                <Input
                    id="tip-employee-name"
                    value={c.employeeName}
                    onChange={(e) => c.setEmployeeName(e.target.value)}
                    autoFocus
                    disabled={c.isSaving}
                />
            </div>
            <TipAmountMethodFields controller={c} />
            {c.method === 'card' && (
                <BankCardSelect
                    bankCards={c.bankCards}
                    value={c.bankCardId}
                    onChange={c.setBankCardId}
                    disabled={c.isSaving}
                />
            )}
            <div className="space-y-2">
                <Label htmlFor="tip-note">توضیحات (اختیاری)</Label>
                <Input
                    id="tip-note"
                    value={c.note}
                    onChange={(e) => c.setNote(e.target.value)}
                    disabled={c.isSaving}
                />
            </div>
            <PayImmediatelyCheckbox
                checked={c.payImmediately}
                onChange={c.setPayImmediately}
                disabled={c.isSaving}
            />
        </>
    )
}

function TipAmountMethodFields({ controller }: { controller: TipCreateDialogController }) {
    const { amount, setAmount, method, setMethod, isSaving } = controller
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
                <Label htmlFor="tip-amount">مبلغ (تومان)</Label>
                <Input
                    id="tip-amount"
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={isSaving}
                />
            </div>
            <div className="space-y-2">
                <Label>روش دریافت</Label>
                <Select
                    value={method}
                    onValueChange={(value) => setMethod(value as 'cash' | 'card')}
                    disabled={isSaving}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="cash">نقدی</SelectItem>
                        <SelectItem value="card">کارت بانکی</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}

interface BankCardSelectProps {
    bankCards: BankCard[]
    value: string
    onChange: (value: string) => void
    disabled: boolean
}

function BankCardSelect({ bankCards, value, onChange, disabled }: BankCardSelectProps) {
    return (
        <div className="space-y-2">
            <Label>کارت بانکی</Label>
            <Select value={value} onValueChange={onChange} disabled={disabled}>
                <SelectTrigger>
                    <SelectValue placeholder="انتخاب کارت" />
                </SelectTrigger>
                <SelectContent>
                    {bankCards.map((card) => (
                        <SelectItem key={card.id} value={String(card.id)}>
                            {card.bank_name} - {card.card_number.slice(-4)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}

interface PayImmediatelyCheckboxProps {
    checked: boolean
    onChange: (checked: boolean) => void
    disabled: boolean
}

function PayImmediatelyCheckbox({ checked, onChange, disabled }: PayImmediatelyCheckboxProps) {
    return (
        <div className="flex items-start gap-2 rounded-lg border p-3">
            <Checkbox
                id="tip-pay-now"
                checked={checked}
                onCheckedChange={(value) => onChange(value === true)}
                disabled={disabled}
            />
            <div>
                <Label htmlFor="tip-pay-now" className="cursor-pointer text-sm font-medium">
                    پرداخت انعام در همین شیفت
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                    در غیر این صورت در آورده‌های شیفت ثبت و به عنوان بدهی انعام نگهداری می‌شود.
                </p>
            </div>
        </div>
    )
}
