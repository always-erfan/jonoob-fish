import { useState } from 'react'
import { toast } from 'sonner'
import { invoiceService } from '@/services/invoice.service'
import { shiftService } from '@/services/shift.service'
import { logger } from '@/utils/logger'
import { formatPrice } from '@/libs/format'
import type { CartItem } from '@/stores/cartStore'
import type { Customer } from 'src/shared/types'
import {
    addCartItemsToInvoice,
    buildPaymentInputs,
    validatePaymentAttempt,
    type PaymentRow,
} from '../paymentUtils'

interface UsePaymentProcessorOptions {
    payments: PaymentRow[]
    items: CartItem[]
    totalAmount: number
    subtotalAmount: number
    totalDiscount: number
    customer: Customer | null
    tipAmount: number
    tipEmployee: string
    tipMethod: 'cash' | 'card'
    tipBankCardId: number | null
    tipPaidImmediately: boolean
    onComplete: () => void
}

export function usePaymentProcessor({
    payments,
    items,
    totalAmount,
    subtotalAmount,
    totalDiscount,
    customer,
    tipAmount,
    tipEmployee,
    tipMethod,
    tipBankCardId,
    tipPaidImmediately,
    onComplete,
}: UsePaymentProcessorOptions) {
    const [isProcessing, setIsProcessing] = useState(false)

    const handleComplete = async () => {
        const validation = validatePaymentAttempt({
            payments,
            totalAmount,
            customer,
            tipAmount,
            tipEmployee,
            tipMethod,
            tipBankCardId,
        })
        if (validation.error) {
            toast.error(validation.error)
            return
        }

        const { creditAmount, checkPayments, normalizedTipAmount } = validation
        setIsProcessing(true)

        try {
            const shift = await shiftService.getOpenShift()
            if (!shift) {
                toast.error('هیچ شیفت بازی وجود ندارد')
                setIsProcessing(false)
                return
            }

            const invoice = await invoiceService.create({
                shift_id: shift.id!,
                user_id: 1,
                customer_id: customer?.id ?? undefined,
            })

            if (!invoice) {
                setIsProcessing(false)
                return
            }

            const itemsAdded = await addCartItemsToInvoice(invoice.id, items)
            if (!itemsAdded) {
                setIsProcessing(false)
                return
            }

            const paymentInputs = buildPaymentInputs(payments, invoice.id, customer)
            const completeSuccess = await invoiceService.complete({
                invoice_id: invoice.id,
                totals: {
                    subtotal: subtotalAmount,
                    discount: totalDiscount,
                    total: totalAmount,
                },
                payments: paymentInputs,
                tips:
                    normalizedTipAmount > 0
                        ? [
                              {
                                  employee_name: tipEmployee.trim(),
                                  amount: normalizedTipAmount,
                                  method: tipMethod,
                                  bank_card_id: tipMethod === 'card' ? tipBankCardId : null,
                                  pay_immediately: tipPaidImmediately,
                              },
                          ]
                        : undefined,
            })

            if (completeSuccess) {
                logger.success(`Invoice ${invoice.invoice_number} completed`)
                toast.success(`فاکتور ${invoice.invoice_number} با موفقیت ثبت شد`)
                if (creditAmount > 0) {
                    toast.info(
                        `مبلغ ${formatPrice(creditAmount)} تومان به بدهی ${customer?.name} اضافه شد`
                    )
                }
                if (checkPayments.length > 0) {
                    toast.info(`چک‌ها برای ${customer?.name} در لیست چک‌ها ثبت شد`)
                }
                if (normalizedTipAmount > 0 && !tipPaidImmediately) {
                    toast.info(
                        `انعام ${formatPrice(normalizedTipAmount)} تومانی در آورده‌های شیفت ثبت و برای پرداخت به ${tipEmployee.trim()} نگهداری می‌شود`
                    )
                }
                onComplete()
            }
        } catch (error) {
            logger.error('Failed to complete payment', error)
            toast.error('خطا در ثبت فاکتور')
        } finally {
            setIsProcessing(false)
        }
    }

    return { isProcessing, handleComplete }
}
