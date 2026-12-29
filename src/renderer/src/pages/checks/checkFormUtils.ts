import {
    createEmptyCheckDetails,
    type CheckDetailsValue,
} from '@/components/common/CheckFields'
import type { Check, CreateCheckInput } from 'src/shared/types'

export function getInitialCheckDetails(check: Check | null): CheckDetailsValue {
    if (!check) return createEmptyCheckDetails()
    return {
        check_number: check.check_number,
        bank_name: check.bank_name ?? '',
        registered_date: check.registered_date,
        due_date: check.due_date,
        notes: check.notes ?? '',
    }
}

export function buildCheckPayload(
    customerId: string,
    amount: number,
    details: CheckDetailsValue
): CreateCheckInput {
    return {
        customer_id: Number(customerId),
        check_number: details.check_number.trim(),
        bank_name: details.bank_name.trim() || null,
        amount,
        registered_date: details.registered_date,
        due_date: details.due_date,
        notes: details.notes.trim() || null,
    }
}
