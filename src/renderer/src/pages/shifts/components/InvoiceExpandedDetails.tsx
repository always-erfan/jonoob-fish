import type { ShiftDetailInvoice } from 'src/shared/types'
import { formatPriceOrDash, formatQuantity, paymentMethodLabels } from '../helpers'

function InvoiceItemRow({ item }: { item: ShiftDetailInvoice['items'][number] }) {
    return (
        <div className="flex items-center justify-between gap-4 text-sm">
            <span>
                {item.product_name} × {formatQuantity(item.quantity)}
                {item.discount > 0 && (
                    <span className="mr-2 text-xs text-muted-foreground">
                        (تخفیف {formatPriceOrDash(item.discount)})
                    </span>
                )}
            </span>
            <span className="font-medium">{formatPriceOrDash(item.total)} تومان</span>
        </div>
    )
}

function InvoicePaymentRow({ payment }: { payment: ShiftDetailInvoice['payments'][number] }) {
    return (
        <div className="flex items-center justify-between gap-4 text-sm">
            <span>
                {paymentMethodLabels[payment.method] ?? payment.method}
                {payment.bank_card_name && (
                    <span className="mr-2 text-xs text-muted-foreground">
                        ({payment.bank_card_name})
                    </span>
                )}
                {payment.card_number_masked && (
                    <span className="mr-2 font-mono text-xs text-muted-foreground">
                        {payment.card_number_masked}
                    </span>
                )}
            </span>
            <span className="font-medium">{formatPriceOrDash(payment.amount)} تومان</span>
        </div>
    )
}

export function InvoiceExpandedDetails({ invoice }: { invoice: ShiftDetailInvoice }) {
    return (
        <div className="space-y-3 py-1 text-right">
            <div>
                <h4 className="mb-2 text-sm font-semibold">اقلام فاکتور</h4>
                {invoice.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground">قلمی برای این فاکتور ثبت نشده است.</p>
                ) : (
                    <div className="space-y-1">
                        {invoice.items.map((item) => (
                            <InvoiceItemRow key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </div>

            <div>
                <h4 className="mb-2 text-sm font-semibold">پرداخت‌ها</h4>
                {invoice.payments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">پرداختی برای این فاکتور ثبت نشده است.</p>
                ) : (
                    <div className="space-y-1">
                        {invoice.payments.map((payment) => (
                            <InvoicePaymentRow key={payment.id} payment={payment} />
                        ))}
                    </div>
                )}
            </div>

            {invoice.notes && (
                <p className="text-xs text-muted-foreground">توضیحات: {invoice.notes}</p>
            )}
        </div>
    )
}
