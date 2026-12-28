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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useCategories } from '@/hooks/useCategories'
import { productService } from '@/services/product.service'
import type { Product } from 'src/shared/types'

interface ProductFormProps {
    product: Product | null
    onClose: () => void
}

interface ProductFormData {
    name: string
    category_id: string
    unit: string
    sale_price: number
    description: string
}

export function ProductForm({ product, onClose }: ProductFormProps) {
    const { categories } = useCategories()
    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<ProductFormData>()

    useEffect(() => {
        if (product) {
            reset({
                name: product.name,
                category_id: product.category_id.toString(),
                unit: product.unit,
                sale_price: product.sale_price,
                description: product.description || '',
            })
        } else {
            reset({
                name: '',
                category_id: '',
                unit: 'kg',
                sale_price: 0,
                description: '',
            })
        }
    }, [product, reset])

    const onSubmit = async (data: ProductFormData) => {
        const productData = {
            name: data.name,
            category_id: Number(data.category_id),
            unit: data.unit as Product['unit'],
            sale_price: data.sale_price,
            description: data.description || null,
        }

        const success = product
            ? await productService.update(product.id!, productData)
            : await productService.create(productData)
        if (success) {
            onClose()
        }
    }

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {product ? 'ویرایش محصول' : 'محصول جدید'}
                    </DialogTitle>
                    <DialogDescription>
                        {product
                            ? 'اطلاعات محصول را ویرایش کنید'
                            : 'یک محصول جدید به فروشگاه اضافه کنید'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">نام محصول</Label>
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
                            <Label htmlFor="category_id">دسته‌بندی</Label>
                            <Select
                                value={watch('category_id')}
                                onValueChange={(value) => setValue('category_id', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="انتخاب دسته‌بندی" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((category) => (
                                        <SelectItem key={category.id} value={category.id!.toString()}>
                                            {category.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.category_id && (
                                <p className="text-sm text-destructive">دسته‌بندی الزامی است</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="unit">واحد</Label>
                            <Select
                                value={watch('unit')}
                                onValueChange={(value) => setValue('unit', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="kg">کیلوگرم</SelectItem>
                                    <SelectItem value="gram">گرم</SelectItem>
                                    <SelectItem value="piece">عدد</SelectItem>
                                    <SelectItem value="package">بسته</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="sale_price">قیمت فروش</Label>
                            <Input
                                id="sale_price"
                                type="number"
                                {...register('sale_price', {
                                    valueAsNumber: true,
                                    required: 'قیمت فروش الزامی است',
                                    min: { value: 0, message: 'قیمت نمی‌تواند منفی باشد' },
                                })}
                            />
                            {errors.sale_price && (
                                <p className="text-sm text-destructive">{errors.sale_price.message}</p>
                            )}
                        </div>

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