import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { InfoRow } from '@/components/common/InfoRow'
import { CheckFields } from '@/components/common/CheckFields'
import { formatPrice } from '@/libs/format'
import { Plus, Trash2 } from 'lucide-react'
import type { BankCard, PaymentMethod } from 'src/shared/types'
import { paymentMethodLabels } from '../invoiceLabels'
import type { EditablePayment } from '../invoiceDetail.utils'
import type { InvoiceDetailState } from '../useInvoiceDetail'

interface PaymentRowProps {
    payment: EditablePayment
    bankCards: BankCard[]
    state: InvoiceDetailState
}

function PaymentEditorRow({ payment, bankCards, state }: PaymentRowProps) {
    const checkLocked = payment.check_status === 'cleared'
    const field = state.changePaymentField
    return (
        <div className="space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[130px] flex-1 space-y-1">
                    <Label className="text-xs">روش پرداخت</Label>
                    <Select value={payment.method} disabled={checkLocked} onValueChange={(value) => state.changePaymentMethod(payment.key, value as PaymentMethod)}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {Object.entries(paymentMethodLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="min-w-[120px] flex-1 space-y-1">
                    <Label className="text-xs">مبلغ (تومان)</Label>
                    <Input type="number" min="0" disabled={checkLocked} value={payment.amount} onChange={(e) => field(payment.key, 'amount', e.target.value)} className="h-9" />
                </div>
                {payment.method === 'card' && (
                    <div className="min-w-[150px] flex-1 space-y-1">
                        <Label className="text-xs">کارت بانکی</Label>
                        <Select value={payment.bank_card_id ? String(payment.bank_card_id) : ''} onValueChange={(value) => field(payment.key, 'bank_card_id', value)}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="انتخاب کارت" /></SelectTrigger>
                            <SelectContent>
                                {bankCards.map((card) => (
                                    <SelectItem key={card.id} value={String(card.id)}>{card.bank_name} - {card.card_number.slice(-4)}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
                <div className="min-w-[130px] flex-1 space-y-1">
                    <Label className="text-xs">شماره پیگیری</Label>
                    <Input value={payment.trace_number} disabled={checkLocked} onChange={(e) => field(payment.key, 'trace_number', e.target.value)} className="h-9" />
                </div>
                <Button variant="ghost" size="icon" className="text-destructive" title="حذف پرداخت" disabled={checkLocked} onClick={() => state.removePayment(payment.key)}>
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
            {payment.method === 'check' && (
                <div className="space-y-1.5">
                    {checkLocked && <p className="text-xs text-amber-700">این چک وصول شده است و اطلاعات آن قابل تغییر نیست.</p>}
                    <CheckFields value={payment.check} onChange={(value) => state.changePaymentCheck(payment.key, value)} disabled={checkLocked} />
                </div>
            )}
        </div>
    )
}

export function InvoicePaymentsEditor({ state }: { state: InvoiceDetailState }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                    <CardTitle className="text-lg">پرداخت‌ها</CardTitle>
                    <CardDescription>روش و مبلغ پرداخت‌ها باید با مبلغ نهایی فاکتور برابر باشد</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={state.addPayment}><Plus className="ml-2 h-4 w-4" />افزودن پرداخت</Button>
            </CardHeader>
            <CardContent className="space-y-3">
                {state.editPayments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">پرداختی ثبت نشده است</p>
                ) : state.editPayments.map((payment) => (
                    <PaymentEditorRow key={payment.key} payment={payment} bankCards={state.bankCards} state={state} />
                ))}
                <div className="flex flex-col items-end gap-1 border-t pt-3 text-sm">
                    <InfoRow label="جمع پرداخت‌ها:" value={`${formatPrice(state.editPaid)} تومان`} />
                    <InfoRow label="باقی‌مانده:" value={`${formatPrice(state.editRemaining)} تومان`} />
                </div>
            </CardContent>
        </Card>
    )
}
