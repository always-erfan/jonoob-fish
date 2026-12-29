import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Product } from 'src/shared/types'
import { ProductCategoryField } from './components/ProductCategoryField'
import { ProductNameField } from './components/ProductNameField'
import { ProductSalePriceField } from './components/ProductSalePriceField'
import { ProductUnitField } from './components/ProductUnitField'
import { useProductForm } from './hooks/useProductForm'

interface ProductFormProps {
    product: Product | null
    onClose: () => void
}

export function ProductForm({ product, onClose }: ProductFormProps) {
    const {
        categories,
        register,
        handleSubmit,
        setValue,
        watch,
        errors,
        isSubmitting,
        onSubmit,
    } = useProductForm(product, onClose)

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{product ? 'ویرایش محصول' : 'محصول جدید'}</DialogTitle>
                    <DialogDescription>
                        {product
                            ? 'اطلاعات محصول را ویرایش کنید'
                            : 'یک محصول جدید به فروشگاه اضافه کنید'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <ProductNameField register={register} error={errors.name?.message} />
                        <ProductCategoryField
                            value={watch('category_id')}
                            categories={categories}
                            hasError={Boolean(errors.category_id)}
                            onChange={(value) => setValue('category_id', value)}
                        />
                        <ProductUnitField
                            value={watch('unit')}
                            onChange={(value) => setValue('unit', value)}
                        />
                        <ProductSalePriceField
                            register={register}
                            error={errors.sale_price?.message}
                        />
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
