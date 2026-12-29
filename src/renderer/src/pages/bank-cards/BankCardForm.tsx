import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { BankCard } from 'src/shared/types'
import { useBankCardForm } from './hooks/useBankCardForm'

interface BankCardFormProps {
    card: BankCard | null
    onClose: () => void
}

export function BankCardForm({ card, onClose }: BankCardFormProps) {
    const f = useBankCardForm(card, onClose)
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{card ? 'ویرایش کارت بانکی' : 'کارت بانکی جدید'}</DialogTitle>
                    <DialogDescription>{card ? 'اطلاعات کارت بانکی را ویرایش کنید' : 'یک کارت بانکی جدید برای پذیرش پرداخت اضافه کنید'}</DialogDescription>
                </DialogHeader>
                <form onSubmit={f.handleSubmit(f.onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="bank_name">نام بانک</Label>
                        <Input id="bank_name" {...f.register('bank_name', { required: 'نام بانک الزامی است' })} autoFocus />
                        {f.errors.bank_name && <p className="text-sm text-destructive">{f.errors.bank_name.message}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="card_number">شماره کارت</Label>
                        <Input id="card_number" {...f.register('card_number', { required: 'شماره کارت الزامی است', minLength: { value: 16, message: 'شماره کارت باید 16 رقم باشد' }, maxLength: { value: 16, message: 'شماره کارت باید 16 رقم باشد' } })} placeholder="1234567890123456" maxLength={16} />
                        {f.errors.card_number && <p className="text-sm text-destructive">{f.errors.card_number.message}</p>}
                    </div>
                    <div className="space-y-2"><Label htmlFor="holder_name">نام دارنده</Label><Input id="holder_name" {...f.register('holder_name')} /></div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>انصراف</Button>
                        <Button type="submit" disabled={f.isSubmitting}>{f.isSubmitting ? 'در حال ذخیره...' : 'ذخیره'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
