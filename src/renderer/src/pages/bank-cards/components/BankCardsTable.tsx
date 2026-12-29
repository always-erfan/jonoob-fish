import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CreditCard, Edit, Trash2 } from 'lucide-react'
import type { BankCard } from 'src/shared/types'

interface BankCardsTableProps {
    bankCards: BankCard[]
    isLoading: boolean
    onEdit: (card: BankCard) => void
    onDelete: (card: BankCard) => void
}

export function BankCardsTable({ bankCards, isLoading, onEdit, onDelete }: BankCardsTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>نام بانک</TableHead><TableHead>شماره کارت</TableHead><TableHead>نام دارنده</TableHead><TableHead>وضعیت</TableHead><TableHead className="w-[100px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={5} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : bankCards.length === 0 ? (
                        <TableRow><TableCell colSpan={5} className="py-8 text-center">هیچ کارتی ثبت نشده است</TableCell></TableRow>
                    ) : bankCards.map((card) => (
                        <TableRow key={card.id}>
                            <TableCell className="font-medium"><div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-muted-foreground" />{card.bank_name}</div></TableCell>
                            <TableCell className="text-right! font-mono">{card.card_number.slice(-4).padStart(card.card_number.length, '****')}</TableCell>
                            <TableCell>{card.holder_name || '-'}</TableCell>
                            <TableCell>{card.active === 1 ? <span className="text-green-600">فعال</span> : <span className="text-destructive">غیرفعال</span>}</TableCell>
                            <TableCell>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => onEdit(card)}><Edit className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" onClick={() => onDelete(card)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
