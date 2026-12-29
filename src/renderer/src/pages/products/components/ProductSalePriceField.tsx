import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { UseFormRegister } from 'react-hook-form'
import type { ProductFormData } from '../types'

interface ProductSalePriceFieldProps {
    register: UseFormRegister<ProductFormData>
    error?: string
}

export function ProductSalePriceField({ register, error }: ProductSalePriceFieldProps) {
    return (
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
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    )
}
