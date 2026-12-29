import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { bankCardService } from '@/services/bankCard.service'
import type { BankCard } from 'src/shared/types'

interface BankCardFormData {
    bank_name: string
    card_number: string
    holder_name: string
}

export function useBankCardForm(card: BankCard | null, onClose: () => void) {
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<BankCardFormData>()
    useEffect(() => {
        reset(card ? {
            bank_name: card.bank_name,
            card_number: card.card_number,
            holder_name: card.holder_name || ''
        } : { bank_name: '', card_number: '', holder_name: '' })
    }, [card, reset])
    const onSubmit = async (data: BankCardFormData) => {
        const payload = {
            bank_name: data.bank_name,
            card_number: data.card_number,
            holder_name: data.holder_name || null,
            active: 1
        }
        if (card) await bankCardService.update(card.id!, payload)
        else await bankCardService.create(payload)
        onClose()
    }
    return { register, handleSubmit, errors, isSubmitting, onSubmit }
}
