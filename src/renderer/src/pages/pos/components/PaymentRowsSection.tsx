import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { BankCard } from 'src/shared/types'
import type { PaymentRow } from '../paymentUtils'
import { PaymentRowEditor } from './PaymentRowEditor'

interface PaymentRowsSectionProps {
    payments: PaymentRow[]
    bankCards: BankCard[]
    onUpdate: <K extends keyof PaymentRow>(id: string, field: K, value: PaymentRow[K]) => void
    onRemove: (id: string) => void
    onAdd: () => void
}

export function PaymentRowsSection({
    payments,
    bankCards,
    onUpdate,
    onRemove,
    onAdd,
}: PaymentRowsSectionProps) {
    return (
        <div className="space-y-3">
            <Label>روش‌های پرداخت فاکتور</Label>
            {payments.map((payment) => (
                <PaymentRowEditor
                    key={payment.id}
                    payment={payment}
                    bankCards={bankCards}
                    canRemove={payments.length > 1}
                    onUpdate={(field, value) => onUpdate(payment.id, field, value)}
                    onRemove={() => onRemove(payment.id)}
                />
            ))}

            <Button variant="outline" size="sm" className="w-full" onClick={onAdd}>
                <Plus className="ml-2 h-4 w-4" />
                افزودن روش پرداخت دیگر
            </Button>
        </div>
    )
}
