import { Button } from '@/components/ui/button'
import { formatNumber } from '@/libs/format'
import { useQuickCheckout } from './hooks/useQuickCheckout'
import { QuickMethodToggle } from './components/QuickMethodToggle'
import { QuickBankCardPicker } from './components/QuickBankCardPicker'
import { QuickTipPanel } from './components/QuickTipPanel'
import { QuickAddCardForm } from './components/QuickAddCardForm'
import { Check, HandCoins, Loader2, Zap } from 'lucide-react'
import type { Customer } from 'src/shared/types'

interface QuickCheckoutProps {
    customer: Customer | null
    onComplete: () => void
}

export function QuickCheckout({ customer, onComplete }: QuickCheckoutProps) {
    const q = useQuickCheckout(customer, onComplete)
    return (
        <div className="mt-3 shrink-0 space-y-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary">
                        <Zap className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold">ثبت سریع</span>
                </div>
                <QuickMethodToggle method={q.method} onChange={q.setMethod} />
                {q.isCard && (
                    <QuickBankCardPicker
                        bankCards={q.bankCards}
                        bankCardId={q.bankCardId}
                        cardsLoaded={q.cardsLoaded}
                        showAddCard={q.showAddCard}
                        onSelect={q.setBankCardId}
                        onToggleAddCard={() => q.setShowAddCard((value) => !value)}
                    />
                )}
                <Button
                    type="button"
                    variant={q.showTip || q.tipAmount > 0 ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => q.setShowTip((value) => !value)}
                    className="h-10 shrink-0 rounded-xl px-3 text-[11px]"
                >
                    <HandCoins className="h-3.5 w-3.5" />
                    انعام
                    {q.tipAmount > 0 && <span className="font-mono text-[10px] opacity-90">{formatNumber(q.tipAmount)}</span>}
                </Button>
                <Button
                    onClick={() => void q.handleQuickCheckout()}
                    disabled={q.items.length === 0 || q.isProcessing}
                    className="ms-auto h-10 shrink-0 rounded-xl px-4 text-xs font-bold shadow-sm max-lg:w-full"
                >
                    {q.isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    {q.isCard ? 'ثبت خرید کارتی' : 'ثبت خرید نقدی'}
                </Button>
            </div>
            {q.showTip && (
                <QuickTipPanel
                    tipEmployee={q.tipEmployee}
                    onTipEmployeeChange={q.setTipEmployee}
                    tipAmount={q.tipAmount}
                    onTipAmountChange={q.setTipAmount}
                    tipPaidImmediately={q.tipPaidImmediately}
                    onTipPaidImmediatelyChange={q.setTipPaidImmediately}
                />
            )}
            {q.isCard && q.showAddCard && (
                <QuickAddCardForm
                    bankName={q.bankName}
                    onBankNameChange={q.setBankName}
                    cardNumber={q.cardNumber}
                    onCardNumberChange={q.setCardNumber}
                    holderName={q.holderName}
                    onHolderNameChange={q.setHolderName}
                    isSaving={q.isSavingCard}
                    onSubmit={q.handleAddCard}
                />
            )}
        </div>
    )
}
