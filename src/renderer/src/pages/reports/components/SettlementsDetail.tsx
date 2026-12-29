import type { ShiftReport } from 'src/shared/types'
import { formatJalali } from '@/libs/jalali'
import { formatPrice } from '@/libs/format'
import { getPaymentMethodName } from '../utils/reportFormat'

interface SettlementsDetailProps {
    settlements: NonNullable<ShiftReport['settlements']>
}

export function SettlementsDetail({ settlements }: SettlementsDetailProps) {
    return (
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <h5 className="font-semibold mb-2">جزئیات وصول مطالبات:</h5>
            <div className="space-y-1">
                {settlements.payments.map((payment) => (
                    <div
                        key={`${payment.source ?? 'credit'}-${payment.payment_id}`}
                        className="flex justify-between text-sm"
                    >
                        <span>
                            {payment.customer_name} (
                            {payment.source === 'check'
                                ? `چک ${payment.check_number ?? ''}${
                                      payment.due_date
                                          ? ` - سررسید ${formatJalali(payment.due_date)}`
                                          : ''
                                  }`
                                : getPaymentMethodName(payment.method)}
                            )
                        </span>
                        <span className="font-medium">
                            {formatPrice(payment.amount)} تومان
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}
