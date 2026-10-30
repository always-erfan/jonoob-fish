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
import { Textarea } from '@/components/ui/textarea'
import { customerService } from '@/services/customer.service'
import type { Customer } from 'src/shared/types'

interface CustomerFormProps {
    customer: Customer | null
    onClose: () => void
}

interface CustomerFormData {
    name: string
    phone: string
    address: string
    notes: string
}

export function CustomerForm({ customer, onClose }: CustomerFormProps) {
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<CustomerFormData>()

    useEffect(() => {
        if (customer) {
            reset({
                name: customer.name,
                phone: customer.phone || '',
                address: customer.address || '',
                notes: customer.notes || '',
            })
        } else {
            reset({
                name: '',
                phone: '',
                address: '',
                notes: '',
            })
        }
    }, [customer, reset])

    const onSubmit = async (data: CustomerFormData) => {
        const customerData = {
            name: data.name,
            phone: data.phone || null,
            address: data.address || null,
            notes: data.notes || null,
            credit: customer?.credit || 0,
            active: 1,
        }

        if (customer) {
            await customerService.update(customer.id!, customerData)
        } else {
            await customerService.create(customerData)
        }
        onClose()
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {customer ? 'ویرایش مشتری' : 'مشتری جدید'}
                    </DialogTitle>
                    <DialogDescription>
                        {customer
                            ? 'اطلاعات مشتری را ویرایش کنید'
                            : 'یک مشتری جدید به سیستم اضافه کنید'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">نام مشتری</Label>
                        <Input
                            id="name"
                            {...register('name', { required: 'نام الزامی است' })}
                            autoFocus
                        />
                        {errors.name && (
                            <p className="text-sm text-destructive">{errors.name.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="phone">شماره تماس</Label>
                        <Input id="phone" type="tel" {...register('phone')} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="address">آدرس</Label>
                        <Textarea id="address" {...register('address')} rows={2} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">یادداشت</Label>
                        <Textarea id="notes" {...register('notes')} rows={2} />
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