import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { UseFormRegister } from 'react-hook-form'
import type { ProductFormData } from '../types'

interface ProductNameFieldProps {
    register: UseFormRegister<ProductFormData>
    error?: string
}

export function ProductNameField({ register, error }: ProductNameFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor="name">نام محصول</Label>
            <Input id="name" {...register('name', { required: 'نام الزامی است' })} autoFocus />
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    )
}
