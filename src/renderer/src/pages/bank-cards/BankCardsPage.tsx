import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { BankCardForm } from './BankCardForm'
import { bankCardService } from '@/services/bankCard.service'
import { Plus, Edit, Trash2, CreditCard } from 'lucide-react'
import type { BankCard } from 'src/shared/types'

export function BankCardsPage() {
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [editingCard, setEditingCard] = useState<BankCard | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [cardToDelete, setCardToDelete] = useState<BankCard | null>(null)

    useEffect(() => {
        loadBankCards()
    }, [])

    const loadBankCards = async () => {
        setIsLoading(true)
        const data = await bankCardService.getAll()
        setBankCards(data)
        setIsLoading(false)
    }

    const handleAdd = () => {
        setEditingCard(null)
        setShowForm(true)
    }

    const handleEdit = (card: BankCard) => {
        setEditingCard(card)
        setShowForm(true)
    }

    const handleDelete = (card: BankCard) => {
        setCardToDelete(card)
        setDeleteDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (cardToDelete) {
            await bankCardService.deactivate(cardToDelete.id!)
            loadBankCards()
            setDeleteDialogOpen(false)
            setCardToDelete(null)
        }
    }

    const handleFormClose = () => {
        setShowForm(false)
        setEditingCard(null)
        loadBankCards()
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">کارت‌های بانکی</h1>
                    <p className="text-muted-foreground">مدیریت کارت‌های پذیرش پرداخت</p>
                </div>
                <Button onClick={handleAdd}>
                    <Plus className="ml-2 h-4 w-4" />
                    کارت جدید
                </Button>
            </div>

            <div className="data-table-shell">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>نام بانک</TableHead>
                            <TableHead>شماره کارت</TableHead>
                            <TableHead>نام دارنده</TableHead>
                            <TableHead>وضعیت</TableHead>
                            <TableHead className="w-[100px]">عملیات</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    در حال بارگذاری...
                                </TableCell>
                            </TableRow>
                        ) : bankCards.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    هیچ کارتی ثبت نشده است
                                </TableCell>
                            </TableRow>
                        ) : (
                            bankCards.map((card) => (
                                <TableRow key={card.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-2">
                                            <CreditCard className="h-4 w-4 text-muted-foreground" />
                                            {card.bank_name}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-right!">
                                        {card.card_number.slice(-4).padStart(card.card_number.length, '****')}
                                    </TableCell>
                                    <TableCell>{card.holder_name || '-'}</TableCell>
                                    <TableCell>
                                        {card.active === 1 ? (
                                            <span className="text-green-600">فعال</span>
                                        ) : (
                                            <span className="text-destructive">غیرفعال</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleEdit(card)}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(card)}
                                                className="text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {showForm && (
                <BankCardForm
                    card={editingCard}
                    onClose={handleFormClose}
                />
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            آیا می‌خواهید کارت {cardToDelete?.bank_name} را حذف کنید؟
                            این عمل قابل بازگشت نیست.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>حذف</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}