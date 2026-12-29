import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Plus } from 'lucide-react'
import { BankCardForm } from './BankCardForm'
import { useBankCardsPage } from './hooks/useBankCardsPage'
import { BankCardsTable } from './components/BankCardsTable'

export function BankCardsPage() {
    const c = useBankCardsPage()
    return (
        <div className="space-y-6">
            <PageHeader title="کارت‌های بانکی" description="مدیریت کارت‌های پذیرش پرداخت"
                actions={<Button onClick={c.add}><Plus className="ml-2 h-4 w-4" />کارت جدید</Button>} />
            <BankCardsTable bankCards={c.bankCards} isLoading={c.isLoading} onEdit={c.edit} onDelete={c.setCardToDelete} />
            {c.showForm && <BankCardForm card={c.editingCard} onClose={c.closeForm} />}
            <ConfirmDialog
                open={Boolean(c.cardToDelete)}
                onOpenChange={(open) => !open && c.setCardToDelete(null)}
                title="آیا مطمئن هستید؟"
                description={`آیا می‌خواهید کارت ${c.cardToDelete?.bank_name ?? ''} را حذف کنید؟ این عمل قابل بازگشت نیست.`}
                confirmLabel="حذف"
                onConfirm={c.confirmDelete}
            />
        </div>
    )
}
