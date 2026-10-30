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
import { categoryService } from '@/services/category.service'
import type { Category } from 'src/shared/types'

interface CategoryFormProps {
    category: Category | null
    onClose: () => void
}

interface CategoryFormData {
    name: string
    description: string
}

export function CategoryForm({ category, onClose }: CategoryFormProps) {
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
        useForm<CategoryFormData>()

    useEffect(() => {
        if (category) {
            reset({
                name: category.name,
                description: category.description || '',
            })
        }
    }, [category, reset])

    const onSubmit = async (data: CategoryFormData) => {
        if (category) {
            await categoryService.update(category.id!, {
                name: data.name,
                description: data.description,
            })
        } else {
            await categoryService.create({
                name: data.name,
                description: data.description,
                active: 1,
            })
        }
        onClose()
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {category ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید'}
                    </DialogTitle>
                    <DialogDescription>
                        {category
                            ? 'اطلاعات دسته‌بندی را ویرایش کنید'
                            : 'یک دسته‌بندی جدید ایجاد کنید'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">نام دسته‌بندی</Label>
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
                        <Label htmlFor="description">توضیحات</Label>
                        <Textarea id="description" {...register('description')} rows={3} />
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