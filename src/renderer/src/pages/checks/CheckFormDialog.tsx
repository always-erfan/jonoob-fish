import type { FormEvent } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CheckFields } from '@/components/common/CheckFields'
import type { Check } from 'src/shared/types'
import { useCheckForm } from './hooks/useCheckForm'

interface CheckFormDialogProps {
    check: Check | null
    onClose: () => void
}

export function CheckFormDialog({ check, onClose }: CheckFormDialogProps) {
    const f = useCheckForm({ check, onClose })
    const submit = (event: FormEvent) => void f.handleSubmit(event)
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>{check ? 'ویرایش چک' : 'ثبت چک جدید'}</DialogTitle>
                    <DialogDescription>اطلاعات چک و تاریخ‌های ثبت و سررسید را وارد کنید</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    {f.linkedToInvoice && (
                        <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">این چک به فاکتور متصل است؛ برای تغییر مشتری یا مبلغ، فاکتور را ویرایش کنید.</p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="check-customer">مشتری *</Label>
                            <Select value={f.customerId} onValueChange={f.setCustomerId} disabled={f.linkedToInvoice}>
                                <SelectTrigger id="check-customer" className="h-9"><SelectValue placeholder="انتخاب مشتری" /></SelectTrigger>
                                <SelectContent>
                                    {f.customers.map((customer) => (
                                        <SelectItem key={customer.id} value={String(customer.id)}>{customer.name}{customer.phone ? ` - ${customer.phone}` : ''}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="check-amount">مبلغ چک (تومان) *</Label>
                            <Input id="check-amount" type="number" min="0" value={f.amount} onChange={(e) => f.setAmount(e.target.value)} disabled={f.linkedToInvoice} className="h-9" placeholder="مبلغ چک" />
                        </div>
                    </div>
                    <CheckFields value={f.details} onChange={f.setDetails} showNotes />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>انصراف</Button>
                        <Button type="submit" disabled={f.isSaving}>{f.isSaving ? 'در حال ذخیره...' : check ? 'ذخیره تغییرات' : 'ثبت چک'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
