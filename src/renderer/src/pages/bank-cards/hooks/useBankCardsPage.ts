import { useEffect, useState } from 'react'
import { bankCardService } from '@/services/bankCard.service'
import type { BankCard } from 'src/shared/types'

export function useBankCardsPage() {
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [editingCard, setEditingCard] = useState<BankCard | null>(null)
    const [cardToDelete, setCardToDelete] = useState<BankCard | null>(null)

    const loadBankCards = async () => {
        setIsLoading(true)
        setBankCards(await bankCardService.getAll())
        setIsLoading(false)
    }

    useEffect(() => { void loadBankCards() }, [])

    const add = () => { setEditingCard(null); setShowForm(true) }
    const edit = (card: BankCard) => { setEditingCard(card); setShowForm(true) }
    const confirmDelete = async () => {
        if (!cardToDelete) return
        await bankCardService.deactivate(cardToDelete.id!)
        await loadBankCards()
        setCardToDelete(null)
    }
    const closeForm = () => { setShowForm(false); setEditingCard(null); void loadBankCards() }

    return {
        bankCards, isLoading, showForm, editingCard, cardToDelete, setCardToDelete,
        add, edit, confirmDelete, closeForm
    }
}
