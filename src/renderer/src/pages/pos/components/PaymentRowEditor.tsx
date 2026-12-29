import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CheckFields } from '@/components/common/CheckFields'
import type { BankCard, PaymentMethod } from 'src/shared/types'
import type { PaymentRow } from '../paymentUtils'
import { BankCardsSelect } from './BankCardsSelect'
import { PaymentMethodSelect } from './PaymentMethodSelect'

interface PaymentRowEditorProps {
    payment: PaymentRow
    bankCards: BankCard[]
    canRemove: boolean
    onUpdate: <K extends keyof PaymentRow>(field: K, value: PaymentRow[K]) => void
    onRemove: () => void
}

export function PaymentRowEditor({
    payment,
    bankCards,
    canRemove,
    onUpdate,
    onRemove,
}: PaymentRowEditorProps) {
    return (
        <div className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[130px] flex-1 space-y-2">
                    <Label className="text-xs">روش</Label>
                    <PaymentMethodSelect
                        value={payment.method}
                        onChange={(value) => onUpdate('method', value as PaymentMethod)}
                    />
                </div>

                <div className="min-w-[120px] flex-1 space-y-2">
                    <Label className="text-xs">مبلغ</Label>
                    <Input
                        type="number"
                        value={payment.amount}
                        onChange={(e) => onUpdate('amount', Number(e.target.value))}
                        className="h-9"
                    />
                </div>

                {payment.method === 'card' && (
                    <div className="min-w-[140px] flex-1 space-y-2">
                        <Label className="text-xs">کارت بانکی</Label>
                        <BankCardsSelect
                            bankCards={bankCards}
                            value={payment.bank_card_id}
                            onChange={(value) => onUpdate('bank_card_id', value)}
                        />
                    </div>
                )}

                {canRemove && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-destructive"
                        onClick={onRemove}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </div>

            {payment.method === 'check' && (
                <CheckFields
                    value={payment.check}
                    onChange={(value) => onUpdate('check', value)}
                    compact
                />
            )}
        </div>
    )
}
