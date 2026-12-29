import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice } from '@/libs/format'
import { DollarSign, Edit, Eye, Trash2, User } from 'lucide-react'
import type { Customer } from 'src/shared/types'

interface CustomersTableProps {
    customers: Customer[]
    isLoading: boolean
    onOpen: (id: number) => void
    onSettle: (customer: Customer) => void
    onEdit: (customer: Customer) => void
    onDelete: (customer: Customer) => void
}

function CustomerActions({ customer, onOpen, onSettle, onEdit, onDelete }: { customer: Customer } & Pick<CustomersTableProps, 'onOpen' | 'onSettle' | 'onEdit' | 'onDelete'>) {
    return (
        <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={() => onOpen(customer.id!)} title="مشاهده پروفایل"><Eye className="h-4 w-4" /></Button>
            {customer.credit > 0 && (
                <Button variant="ghost" size="icon" onClick={() => onSettle(customer)} title="تسویه نسیه"><DollarSign className="h-4 w-4 text-green-600" /></Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => onEdit(customer)}><Edit className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onDelete(customer)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
        </div>
    )
}

export function CustomersTable({ customers, isLoading, onOpen, onSettle, onEdit, onDelete }: CustomersTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>نام</TableHead><TableHead>شماره تماس</TableHead><TableHead>آدرس</TableHead><TableHead>مانده بدهی</TableHead><TableHead>وضعیت</TableHead><TableHead className="w-[150px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={6} className="py-8 text-center">در حال بارگذاری...</TableCell></TableRow>
                    ) : customers.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="py-8 text-center">مشتری‌ای یافت نشد</TableCell></TableRow>
                    ) : customers.map((customer) => (
                        <TableRow key={customer.id}>
                            <TableCell className="font-medium"><div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" />{customer.name}</div></TableCell>
                            <TableCell>{customer.phone || '-'}</TableCell>
                            <TableCell className="max-w-xs truncate">{customer.address || '-'}</TableCell>
                            <TableCell>{customer.credit > 0 ? <Badge variant="destructive">{formatPrice(customer.credit)} تومان</Badge> : <Badge variant="secondary">بدون بدهی</Badge>}</TableCell>
                            <TableCell>{customer.active === 1 ? <span className="text-green-600">فعال</span> : <span className="text-destructive">غیرفعال</span>}</TableCell>
                            <TableCell><CustomerActions customer={customer} onOpen={onOpen} onSettle={onSettle} onEdit={onEdit} onDelete={onDelete} /></TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
