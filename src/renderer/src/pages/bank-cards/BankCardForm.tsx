import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
import { bankCardService } from '@/services/bankCard.service'
import type { BankCard } from 'src/shared/types'

interface BankCardFormProps {
    card: BankCard | null
    onClose: () => void
}

interface BankCardFormData {
    bank_name: string
    card_number: string
    holder_name: string
}

export function BankCardForm({ card, onClose }: BankCardFormProps) {
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<BankCardFormData>()

    useEffect(() => {
        if (card) {
            reset({
                bank_name: card.bank_name,
                card_number: card.card_number,
                holder_name: card.holder_name || '',
            })
        } else {
            reset({
                bank_name: '',
                card_number: '',
                holder_name: '',
            })
        }
    }, [card, reset])

    const onSubmit = async (data: BankCardFormData) => {
        const cardData = {
            bank_name: data.bank_name,
            card_number: data.card_number,
            holder_name: data.holder_name || null,
            active: 1,
        }

        if (card) {
            await bankCardService.update(card.id!, cardData)
        } else {
            await bankCardService.create(cardData)
        }
        onClose()
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {card ? 'ویرایش کارت بانکی' : 'کارت بانکی جدید'}
                    </DialogTitle>
                    <DialogDescription>
                        {card
                            ? 'اطلاعات کارت بانکی را ویرایش کنید'
                            : 'یک کارت بانکی جدید برای پذیرش پرداخت اضافه کنید'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="bank_name">نام بانک</Label>
                        <Input
                            id="bank_name"
                            {...register('bank_name', { required: 'نام بانک الزامی است' })}
                            autoFocus
                        />
                        {errors.bank_name && (
                            <p className="text-sm text-destructive">{errors.bank_name.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="card_number">شماره کارت</Label>
                        <Input
                            id="card_number"
                            {...register('card_number', {
                                required: 'شماره کارت الزامی است',
                                minLength: { value: 16, message: 'شماره کارت باید 16 رقم باشد' },
                                maxLength: { value: 16, message: 'شماره کارت باید 16 رقم باشد' },
                            })}
                            placeholder="1234567890123456"
                            maxLength={16}
                        />
                        {errors.card_number && (
                            <p className="text-sm text-destructive">{errors.card_number.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="holder_name">نام دارنده</Label>
                        <Input id="holder_name" {...register('holder_name')} />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            انصراف
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'در حال ذخیره...' : 'ذخیره'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}