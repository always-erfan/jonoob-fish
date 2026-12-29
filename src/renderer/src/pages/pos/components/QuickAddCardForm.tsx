import type { FormEvent } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { QuickFormField } from './QuickFormField'

interface QuickAddCardFormProps {
    bankName: string
    onBankNameChange: (value: string) => void
    cardNumber: string
    onCardNumberChange: (value: string) => void
    holderName: string
    onHolderNameChange: (value: string) => void
    isSaving: boolean
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function QuickAddCardForm(props: QuickAddCardFormProps) {
    return (
        <form
            onSubmit={props.onSubmit}
            className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-border bg-secondary/30 p-2.5"
        >
            <QuickFormField id="quick-bank-name" label="نام بانک" className="min-w-[130px] flex-1 space-y-1">
                <Input
                    id="quick-bank-name"
                    value={props.bankName}
                    onChange={(event) => props.onBankNameChange(event.target.value)}
                    placeholder="مثلاً ملت"
                    className="h-8 rounded-lg text-xs"
                    autoFocus
                />
            </QuickFormField>
            <QuickFormField
                id="quick-card-number"
                label="شماره کارت"
                className="min-w-[150px] flex-1 space-y-1"
            >
                <Input
                    id="quick-card-number"
                    value={props.cardNumber}
                    onChange={(event) =>
                        props.onCardNumberChange(event.target.value.replace(/\D/g, '').slice(0, 16))
                    }
                    dir="ltr"
                    inputMode="numeric"
                    placeholder="1234567890123456"
                    className="h-8 rounded-lg text-left font-mono text-xs"
                />
            </QuickFormField>
            <QuickFormField
                id="quick-holder-name"
                label="نام دارنده"
                className="min-w-[130px] flex-1 space-y-1"
            >
                <Input
                    id="quick-holder-name"
                    value={props.holderName}
                    onChange={(event) => props.onHolderNameChange(event.target.value)}
                    className="h-8 rounded-lg text-xs"
                />
            </QuickFormField>
            <Button
                type="submit"
                size="sm"
                disabled={props.isSaving}
                className="h-8 rounded-lg px-3 text-[11px]"
            >
                {props.isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                    <Plus className="h-3.5 w-3.5" />
                )}
                ذخیره کارت
            </Button>
        </form>
    )
}
