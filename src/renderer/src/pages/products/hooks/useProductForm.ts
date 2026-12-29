import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useCategories } from '@/hooks/useCategories'
import { productService } from '@/services/product.service'
import type { Product } from 'src/shared/types'
import type { ProductFormData } from '../types'

export function useProductForm(product: Product | null, onClose: () => void) {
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

    return {
        categories,
        register,
        handleSubmit,
        setValue,
        watch,
        errors,
        isSubmitting,
        onSubmit,
    }
}
