import type { PaymentFormState } from '../hooks/usePaymentForm'
import { PaymentSummary } from './PaymentSummary'
import { PaymentCustomerRow } from './PaymentCustomerRow'
import { PaymentTipSection } from './PaymentTipSection'
import { PaymentRowsSection } from './PaymentRowsSection'
import { PaymentTotals } from './PaymentTotals'

interface PaymentModalBodyProps {
    form: PaymentFormState
    subtotalAmount: number
    totalDiscount: number
    totalAmount: number
    totalPaid: number
    remainingAmount: number
}

export function PaymentModalBody({
    form,
    subtotalAmount,
    totalDiscount,
    totalAmount,
    totalPaid,
    remainingAmount,
}: PaymentModalBodyProps) {
    return (
        <div className="space-y-4 py-2">
            <PaymentSummary
                subtotalAmount={subtotalAmount}
                totalDiscount={totalDiscount}
                totalAmount={totalAmount}
                tipAmount={form.tipAmount}
            />
            <PaymentCustomerRow
                customer={form.customer}
                onOpenSelect={() => form.setShowCustomerSelect(true)}
            />
            <PaymentTipSection
                tipEmployee={form.tipEmployee}
                onTipEmployeeChange={form.setTipEmployee}
                tipAmount={form.tipAmount}
                onTipAmountChange={form.setTipAmount}
                tipMethod={form.tipMethod}
                onTipMethodChange={form.setTipMethod}
                tipBankCardId={form.tipBankCardId}
                onTipBankCardIdChange={form.setTipBankCardId}
                tipPaidImmediately={form.tipPaidImmediately}
                onTipPaidImmediatelyChange={form.setTipPaidImmediately}
                bankCards={form.bankCards}
            />
            <PaymentRowsSection
                payments={form.payments}
                bankCards={form.bankCards}
                onUpdate={form.handleUpdatePayment}
                onRemove={form.handleRemovePayment}
                onAdd={form.handleAddPayment}
            />
            <PaymentTotals
                totalPaid={totalPaid}
                remainingAmount={remainingAmount}
                totalAmount={totalAmount}
                tipAmount={form.tipAmount}
            />
        </div>
    )
}
