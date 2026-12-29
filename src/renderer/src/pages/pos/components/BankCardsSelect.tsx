import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import type { BankCard } from 'src/shared/types'

interface BankCardsSelectProps {
    bankCards: BankCard[]
    value: number | null
    onChange: (cardId: number) => void
}

export function BankCardsSelect({ bankCards, value, onChange }: BankCardsSelectProps) {
    return (
        <Select
            value={value?.toString() || ''}
            onValueChange={(selected) => onChange(Number(selected))}
        >
            <SelectTrigger className="h-9">
                <SelectValue placeholder="انتخاب کارت" />
            </SelectTrigger>
            <SelectContent>
                {bankCards.map((card) => (
                    <SelectItem key={card.id} value={card.id!.toString()}>
                        {card.bank_name} - {card.card_number.slice(-4)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}
