import { Card, CardContent } from '@/components/ui/card'
import { useCartStore } from '@/stores/cartStore'
import { useScaleStore } from '@/stores/scaleStore'
import type { Product } from 'src/shared/types'
import { toast } from 'sonner'

interface ProductCardProps {
    product: Product
}

export function ProductCard({ product }: ProductCardProps) {
    const addItem = useCartStore((state) => state.addItem)
    const { weight, isStable } = useScaleStore()

    const handleClick = () => {
        // Check if product is weight-based
        if (product.unit === 'kg' || product.unit === 'gram') {
            if (!isStable) {
                toast.error('لطفاً صبر کنید تا وزن تثبیت شود')
                return
            }
            if (weight <= 0) {
                toast.error('وزن معتبر نیست')
                return
            }
            addItem(product, weight)
        } else {
            // For piece-based products, add 1 unit
            addItem(product, 1)
        }
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    return (
        <Card
            className="cursor-pointer hover:shadow-lg transition-shadow hover:border-primary"
            onClick={handleClick}
        >
            <CardContent className="p-4">
                <div className="flex flex-col gap-2">
                    <h3 className="font-semibold text-sm line-clamp-2">{product.name}</h3>
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                            {product.unit === 'kg' ? 'کیلوگرم' : product.unit === 'gram' ? 'گرم' : 'عدد'}
                        </span>
                        <span className="text-sm font-bold text-primary">
                            {formatPrice(product.sale_price)}
                        </span>
                    </div>
                    {product.current_stock <= product.min_stock && (
                        <div className="text-xs text-destructive">موجودی کم</div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}