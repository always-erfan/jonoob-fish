import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { BankCard } from 'src/shared/types'

interface QuickBankCardPickerProps {
    bankCards: BankCard[]
    bankCardId: number | null
    cardsLoaded: boolean
    showAddCard: boolean
    onSelect: (cardId: number | null) => void
    onToggleAddCard: () => void
}

export function QuickBankCardPicker({
    bankCards,
    bankCardId,
    cardsLoaded,
    showAddCard,
    onSelect,
    onToggleAddCard,
}: QuickBankCardPickerProps) {
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {bankCards.map((card) => (
                <Button
                    key={card.id}
                    type="button"
                    variant={card.id === bankCardId ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onSelect(card.id ?? null)}
                    className="h-8 rounded-lg px-2.5 text-[11px]"
                >
                    {card.bank_name}
                    <span className="font-mono text-[10px] opacity-80">
                        {card.card_number.slice(-4)}
                    </span>
                </Button>
            ))}
            {cardsLoaded && bankCards.length === 0 && (
                <span className="text-[11px] text-muted-foreground">
                    کارت بانکی ثبت نشده است
                </span>
            )}
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onToggleAddCard}
                className="h-8 rounded-lg px-2.5 text-[11px]"
            >
                {showAddCard ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {showAddCard ? 'بستن' : 'کارت جدید'}
            </Button>
        </div>
    )
}
