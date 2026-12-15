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
            className="group cursor-pointer rounded-xl border-border shadow-none transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md active:translate-y-0"
            onClick={handleClick}
        >
            <CardContent className="p-3 md:p-3.5">
                <div className="flex flex-col gap-2">
                    <h3 className="line-clamp-2 min-h-10 text-[12px] font-semibold leading-5 md:text-[13px]">{product.name}</h3>
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                            {product.unit === 'kg' ? 'کیلوگرم' : product.unit === 'gram' ? 'گرم' : 'عدد'}
                        </span>
                        <span className="text-[13px] font-bold text-primary tabular-nums">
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