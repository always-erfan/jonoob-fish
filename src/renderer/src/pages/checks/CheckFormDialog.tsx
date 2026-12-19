import { useEffect, useState, type FormEvent } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    CheckFields,
    createEmptyCheckDetails,
    validateCheckDetails,
    type CheckDetailsValue,
} from '@/components/common/CheckFields'
import { customerService } from '@/services/customer.service'
import { checkService } from '@/services/check.service'
import { toast } from 'sonner'
import type { Check, Customer } from 'src/shared/types'

interface CheckFormDialogProps {
    check: Check | null
    onClose: () => void
}

export function CheckFormDialog({ check, onClose }: CheckFormDialogProps) {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [customerId, setCustomerId] = useState<string>(check?.customer_id ? String(check.customer_id) : '')
    const [amount, setAmount] = useState<string>(check ? String(check.amount) : '')
    const [details, setDetails] = useState<CheckDetailsValue>(
        check
            ? {
                  check_number: check.check_number,
                  bank_name: check.bank_name ?? '',
                  registered_date: check.registered_date,
                  due_date: check.due_date,
                  notes: check.notes ?? '',
              }
            : createEmptyCheckDetails()
    )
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
            const payload = {
                customer_id: Number(customerId),
                check_number: details.check_number.trim(),
                bank_name: details.bank_name.trim() || null,
                amount: amountValue,
                registered_date: details.registered_date,
                due_date: details.due_date,
                notes: details.notes.trim() || null,
            }
            const success = check
                ? await checkService.update(check.id!, payload)
                : await checkService.create(payload)
            if (success) onClose()
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>{check ? 'ویرایش چک' : 'ثبت چک جدید'}</DialogTitle>
                    <DialogDescription>
                        اطلاعات چک و تاریخ‌های ثبت و سررسید را وارد کنید
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {linkedToInvoice && (
                        <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">
                            این چک به فاکتور متصل است؛ برای تغییر مشتری یا مبلغ، فاکتور را ویرایش کنید.
                        </p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="check-customer">مشتری *</Label>
                            <Select
                                value={customerId}
                                onValueChange={setCustomerId}
                                disabled={linkedToInvoice}
                            >
                                <SelectTrigger id="check-customer" className="h-9">
                                    <SelectValue placeholder="انتخاب مشتری" />
                                </SelectTrigger>
                                <SelectContent>
                                    {customers.map((customer) => (
                                        <SelectItem key={customer.id} value={String(customer.id)}>
                                            {customer.name}
                                            {customer.phone ? ` - ${customer.phone}` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="check-amount">مبلغ چک (تومان) *</Label>
                            <Input
                                id="check-amount"
                                type="number"
                                min="0"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                disabled={linkedToInvoice}
                                className="h-9"
                                placeholder="مبلغ چک"
                            />
                        </div>
                    </div>

                    <CheckFields value={details} onChange={setDetails} showNotes />

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            انصراف
                        </Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? 'در حال ذخیره...' : check ? 'ذخیره تغییرات' : 'ثبت چک'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
