import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
    CustomerLedgerEntry,
    CreditInvoiceInfo,
    CreditSettlementInput,
    Customer
} from '../../shared/types'
import { validateCheckFields } from './check.validation'

export interface AddCreditInput {
    customer_id: number
    amount: number
    invoice_id: number
    shift_id: number
    user_id: number
}

export interface ReceivePaymentResult {
    payment_id: number
    settled_amount: number
    remaining_customer_credit: number
    settled_invoices: Array<{
        invoice_id: number
        invoice_number: string
        settled_amount: number
        remaining: number
    }>
}

export class CreditService {
    /**
     * Add credit to customer when an invoice is completed with credit payment.
     * Called from InvoiceService.complete()
     */
    addCredit(input: AddCreditInput): ServiceResult {
        try {
            const customer = models.customer!.findById(input.customer_id)
            if (!customer) {
                return { success: false, error: 'Customer not found' }
            }

            // Update customer credit balance
            models.customer!.updateCredit(input.customer_id, input.amount)

            // Record transaction in ledger
            models.customerTransaction!.create({
                customer_id: input.customer_id,
                type: 'credit_created',
                amount: input.amount,
                reference_invoice_id: input.invoice_id,
                description: `Credit created from invoice settlement`
            })

            return { success: true }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Receive payment for credit settlement.
     * Supports both specific invoice selection and FIFO (oldest first).
     */

    receiveCreditPayment(input: CreditSettlementInput): ServiceResult<ReceivePaymentResult> {
        try {
            const customer = models.customer!.findById(input.customer_id)
            if (!customer) {
                return { success: false, error: 'Customer not found' }
            }

            if (input.amount <= 0) {
                return { success: false, error: 'مبلغ پرداختی باید بیشتر از صفر باشد' }
            }

            if (!['cash', 'card', 'transfer', 'check'].includes(input.method)) {
                return { success: false, error: 'روش پرداخت نامعتبر است' }
            }

            if (input.method === 'check') {
                const checkError = validateCheckFields({
                    check_number: input.check?.check_number,
                    amount: input.amount,
                    registered_date: input.check?.registered_date,
                    due_date: input.check?.due_date
                })
                if (checkError) {
                    return { success: false, error: checkError }
                }
            }

            // Get outstanding credit invoices
            let outstandingInvoices = models.invoiceCreditPayment!.getCreditInvoicesByCustomer(input.customer_id)

            if (outstandingInvoices.length === 0) {
                return { success: false, error: 'فاکتور بدهکاری برای این مشتری وجود ندارد' }
            }

            // If specific invoices are targeted, filter them
            if (input.target_invoice_ids && input.target_invoice_ids.length > 0) {
                outstandingInvoices = outstandingInvoices.filter(
                    inv => input.target_invoice_ids!.includes(inv.invoice_id)
                )

                if (outstandingInvoices.length === 0) {
                    return { success: false, error: 'فاکتور بدهکار انتخاب‌شده یافت نشد' }
                }
            }

            // Calculate total outstanding for the selected invoices
            const totalOutstanding = outstandingInvoices.reduce((sum, inv) => sum + inv.remaining, 0)

            if (input.amount > totalOutstanding + 0.001) {
                return {
                    success: false,
                    error: `مبلغ پرداختی (${input.amount}) بیشتر از بدهی قابل تسویه (${totalOutstanding}) است`
                }
            }

            // Sort by creation date (FIFO - oldest first)
            outstandingInvoices.sort((a, b) =>
                new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            )

            // Create the payment record first (invoice_id can now be null for settlements)
            const paymentId = models.payment!.create({
                invoice_id: null,  // Settlement payments don't belong to a specific invoice
                customer_id: input.customer_id,
                amount: input.amount,
                method: input.method,
                bank_card_id: input.method === 'card' ? input.bank_card_id ?? null : null,
                is_credit: 0,
                payment_purpose: 'credit_settlement',
                notes: input.method === 'check'
                    ? input.check?.notes?.trim() || 'Credit settlement payment'
                    : 'Credit settlement payment'
            })

            if (input.method === 'check' && input.check) {
                models.check!.create({
                    customer_id: input.customer_id,
                    invoice_id: null,
                    payment_id: paymentId,
                    check_number: input.check.check_number.trim(),
                    bank_name: input.check.bank_name?.trim() || null,
                    amount: input.amount,
                    registered_date: input.check.registered_date,
                    due_date: input.check.due_date,
                    notes: input.check.notes?.trim() || null
                })
            }

            console.log(`💰 Created settlement payment #${paymentId} for ${input.amount}`)

            // Distribute payment across invoices
            let remainingAmount = input.amount
            const settledInvoices: ReceivePaymentResult['settled_invoices'] = []

            for (const invoice of outstandingInvoices) {
                if (remainingAmount <= 0) break

                const settleAmount = Math.min(remainingAmount, invoice.remaining)

                // Record in invoice_credit_payments
                const icpId = models.invoiceCreditPayment!.create({
                    invoice_id: invoice.invoice_id,
                    payment_id: paymentId,
                    amount: settleAmount
                })

                console.log(`📝 Created invoice_credit_payment #${icpId}: invoice=${invoice.invoice_id}, amount=${settleAmount}`)

                // Update invoice credit status
                const currentInvoice = models.invoice!.findById(invoice.invoice_id)
                if (currentInvoice) {
                    const newPaidCredit = models.invoiceCreditPayment!.getPaidAmountForInvoice(
                        invoice.invoice_id
                    )
                    models.invoice!.updateCreditStatus(invoice.invoice_id, newPaidCredit)
                    console.log(`🔄 Updated invoice ${invoice.invoice_id}: paid_credit=${newPaidCredit}`)
                }

                settledInvoices.push({
                    invoice_id: invoice.invoice_id,
                    invoice_number: invoice.invoice_number,
                    settled_amount: settleAmount,
                    remaining: invoice.remaining - settleAmount
                })

                remainingAmount -= settleAmount
            }

            // Update customer credit balance
            models.customer!.updateCredit(input.customer_id, -input.amount)
            console.log(`👤 Updated customer ${input.customer_id} credit balance`)

            // Record transaction in ledger
            models.customerTransaction!.create({
                customer_id: input.customer_id,
                type: 'payment_received',
                amount: -input.amount,
                reference_payment_id: paymentId,
                description: `Credit settlement payment received`
            })

            // Get updated customer balance
            const updatedCustomer = models.customer!.findById(input.customer_id)
            const remainingCredit = updatedCustomer?.credit ?? 0

            console.log(`✅ Settlement complete. Remaining credit: ${remainingCredit}`)

            return {
                success: true,
                data: {
                    payment_id: paymentId,
                    settled_amount: input.amount,
                    remaining_customer_credit: remainingCredit,
                    settled_invoices: settledInvoices
                }
            }
        } catch (error) {
            console.error('❌ receiveCreditPayment error:', error)
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Get all credit invoices for a customer with their payment status
     */
    getCreditInvoices(customerId: number): ServiceResult<CreditInvoiceInfo[]> {
        try {
            const invoices = models.invoiceCreditPayment!.getCreditInvoicesByCustomer(customerId)
            return { success: true, data: invoices }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Get customer ledger (all transactions with running balance)
     */
    getCustomerLedger(customerId: number): ServiceResult<CustomerLedgerEntry[]> {
        try {
            const transactions = models.customerTransaction!.findByCustomer(customerId)

            // Calculate running balance
            let balance = 0
            const ledger: CustomerLedgerEntry[] = transactions
                .sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime())
                .map(t => {
                    balance += t.amount
                    return {
                        id: t.id!,
                        type: t.type,
                        amount: t.amount,
                        description: t.description ?? null,
                        invoice_number: null, // Will be enriched below
                        created_at: t.created_at!,
                        balance_after: balance
                    }
                })

            // Enrich with invoice numbers where available
            for (const entry of ledger) {
                const transaction = transactions.find(t => t.id === entry.id)
                if (transaction?.reference_invoice_id) {
                    const invoice = models.invoice!.findById(transaction.reference_invoice_id)
                    if (invoice) {
                        entry.invoice_number = invoice.invoice_number
                    }
                }
            }

            return { success: true, data: ledger }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Get customer current balance
     */
    getCustomerBalance(customerId: number): ServiceResult<{ credit: number }> {
        try {
            const customer = models.customer!.findById(customerId)
            if (!customer) {
                return { success: false, error: 'Customer not found' }
            }
            return { success: true, data: { credit: customer.credit } }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Get all settlements (credit payments received) for a shift.
     * Used in shift report for "آورده‌ها"
     */
    getSettlementsByShift(shiftId: number): ServiceResult<{
        total_amount: number
        count: number
        payments: Array<{
            payment_id: number
            customer_id: number
            customer_name: string
            amount: number
            method: string
            bank_card_id?: number | null
            created_at: string
        }>
    }> {
        try {
            const payments = models.payment!.findSettlementsByShift(shiftId)

            const paymentDetails = payments.map(p => {
                const customer = p.customer_id ? models.customer!.findById(p.customer_id) : null
                return {
                    payment_id: p.id!,
                    customer_id: p.customer_id ?? 0,
                    customer_name: customer?.name ?? 'Unknown',
                    amount: p.amount,
                    method: p.method,
                    bank_card_id: p.bank_card_id ?? null,
                    created_at: p.created_at!
                }
            })

            const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0)

            return {
                success: true,
                data: {
                    total_amount: totalAmount,
                    count: payments.length,
                    payments: paymentDetails
                }
            }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Get all debtors with their outstanding amounts
     */
    getDebtors(): ServiceResult<Array<Customer & { outstanding_invoices: number }>> {
        try {
            const debtors = models.customer!.findDebtors()

            const result = debtors.map(customer => {
                const outstandingInvoices = models.invoiceCreditPayment!.getCreditInvoicesByCustomer(customer.id!)
                return {
                    ...customer,
                    outstanding_invoices: outstandingInvoices.length
                }
            })

            return { success: true, data: result }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }
}

export const creditService = new CreditService()