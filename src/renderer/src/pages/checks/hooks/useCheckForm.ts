import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { validateCheckDetails, type CheckDetailsValue } from '@/components/common/CheckFields'
import { checkService } from '@/services/check.service'
import { customerService } from '@/services/customer.service'
import type { Check, Customer } from 'src/shared/types'
import { buildCheckPayload, getInitialCheckDetails } from '../checkFormUtils'

interface UseCheckFormParams {
    check: Check | null
    onClose: () => void
}

export function useCheckForm({ check, onClose }: UseCheckFormParams) {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [customerId, setCustomerId] = useState<string>(
        check?.customer_id ? String(check.customer_id) : ''
    )
    const [amount, setAmount] = useState<string>(check ? String(check.amount) : '')
    const [details, setDetails] = useState<CheckDetailsValue>(() => getInitialCheckDetails(check))
    const [isSaving, setIsSaving] = useState(false)
    const linkedToInvoice = Boolean(check?.invoice_id || check?.payment_id)

    useEffect(() => {
        const loadCustomers = async () => {
            const list = await customerService.getAll()
            setCustomers(
                list.filter((customer) => customer.active === 1 || customer.id === check?.customer_id)
            )
        }
        loadCustomers()
    }, [check?.customer_id])

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        if (!customerId) {
            toast.error('انتخاب مشتری الزامی است')
            return
        }
        const amountValue = Number(amount)
        if (!Number.isFinite(amountValue) || amountValue <= 0) {
            toast.error('مبلغ چک باید بیشتر از صفر باشد')
            return
        }
        const checkError = validateCheckDetails(details)
        if (checkError) {
            toast.error(checkError)
            return
        }

        setIsSaving(true)
        try {
            const payload = buildCheckPayload(customerId, amountValue, details)
            const success = check
                ? await checkService.update(check.id!, payload)
                : await checkService.create(payload)
            if (success) onClose()
        } finally {
            setIsSaving(false)
        }
    }

    return {
        customers,
        customerId,
        setCustomerId,
        amount,
        setAmount,
        details,
        setDetails,
        isSaving,
        linkedToInvoice,
        handleSubmit,
    }
}
