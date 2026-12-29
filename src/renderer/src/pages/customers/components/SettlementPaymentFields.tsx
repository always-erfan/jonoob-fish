import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CheckFields } from '@/components/common/CheckFields'
import { formatPrice } from '@/libs/format'
import { Banknote, CreditCard, FileText, Landmark } from 'lucide-react'
import type { SettlementPaymentMethod } from 'src/shared/types'
import type { SettlementState } from '../hooks/useSettlementModal'

export function SettlementPaymentFields({ state }: { state: SettlementState }) {
    const { paymentMethod, bankCardId, bankCards, checkDetails } = state
    return (
        <>
            <div className="space-y-2">
                <Label htmlFor="amount">مبلغ پرداختی (تومان)</Label>
                <Input id="amount" type="number" value={state.amount} onChange={(e) => state.setAmount(Number(e.target.value))} min={0} max={state.maxPayable} />
                <div className="flex justify-between text-sm text-muted-foreground">
                    <span>مبلغ انتخاب شده: {formatPrice(state.selectedTotal)} تومان</span>
                    <span>کل بدهی: {formatPrice(state.totalOutstanding)} تومان</span>
                </div>
            </div>
            <div className="space-y-2">
                <Label>روش پرداخت</Label>
                <Select value={paymentMethod} onValueChange={(value) => state.setPaymentMethod(value as SettlementPaymentMethod)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="cash"><div className="flex items-center gap-2"><Banknote className="h-4 w-4" />نقدی</div></SelectItem>
                        <SelectItem value="card"><div className="flex items-center gap-2"><CreditCard className="h-4 w-4" />کارت بانکی</div></SelectItem>
                        <SelectItem value="transfer"><div className="flex items-center gap-2"><Landmark className="h-4 w-4" />انتقال وجه</div></SelectItem>
                        <SelectItem value="check"><div className="flex items-center gap-2"><FileText className="h-4 w-4" />چک</div></SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {paymentMethod === 'card' && (
                <div className="space-y-2">
                    <Label>کارت بانکی</Label>
                    <Select value={bankCardId?.toString() || ''} onValueChange={(value) => state.setBankCardId(Number(value))}>
                        <SelectTrigger><SelectValue placeholder="انتخاب کارت" /></SelectTrigger>
                        <SelectContent>
                            {bankCards.map((card) => <SelectItem key={card.id} value={card.id!.toString()}>{card.bank_name} - {card.card_number.slice(-4)}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            )}
            {paymentMethod === 'check' && (
                <div className="space-y-2">
                    <Label>اطلاعات چک</Label>
                    <CheckFields value={checkDetails} onChange={state.setCheckDetails} compact />
                    <p className="text-xs text-muted-foreground">چک تا زمان وصول در «لیست چک‌ها» به صورت در انتظار وصول ثبت می‌شود و پس از ثبت وصول، مبلغ آن در آورده‌های شیفت لحاظ خواهد شد.</p>
                </div>
            )}
        </>
    )
}
