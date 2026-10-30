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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useShiftStore } from '@/stores/shiftStore'
import { expenseService } from '@/services/expense.service'

interface ExpenseFormProps {
    onClose: () => void
}

interface ExpenseFormData {
    category: string
    description: string
    amount: number
}

export function ExpenseForm({ onClose }: ExpenseFormProps) {
    const { currentShift } = useShiftStore()
    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<ExpenseFormData>()

    const onSubmit = async (data: ExpenseFormData) => {
        if (!currentShift) return

        await expenseService.create({
            shift_id: currentShift.id!,
            amount: data.amount,
            category: data.category || null,
            description: data.description,
            user_id: 1, // TODO: Get from auth store
        })
        onClose()
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>ثبت هزینه جدید</DialogTitle>
                    <DialogDescription>
                        هزینه‌های شیفت جاری را ثبت کنید
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="category">دسته‌بندی</Label>
                        <Select
                            value={watch('category')}
                            onValueChange={(value) => setValue('category', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="انتخاب دسته‌بندی" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="purchase">خرید</SelectItem>
                                <SelectItem value="transport">حمل و نقل</SelectItem>
                                <SelectItem value="maintenance">تعمیرات</SelectItem>
                                <SelectItem value="utilities">آب و برق</SelectItem>
                                <SelectItem value="other">سایر</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">شرح هزینه</Label>
                        <Input
                            id="description"
                            {...register('description', { required: 'شرح هزینه الزامی است' })}
                            autoFocus
                        />
                        {errors.description && (
                            <p className="text-sm text-destructive">{errors.description.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="amount">مبلغ (تومان)</Label>
                        <Input
                            id="amount"
                            type="number"
                            {...register('amount', {
                                required: 'مبلغ الزامی است',
                                valueAsNumber: true,
                                min: { value: 0, message: 'مبلغ نمی‌تواند منفی باشد' },
                            })}
                        />
                        {errors.amount && (
                            <p className="text-sm text-destructive">{errors.amount.message}</p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            انصراف
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'در حال ثبت...' : 'ثبت هزینه'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}