import { formatPrice } from '@/libs/format'
import { formatWeightForUnit } from '@/utils/weight'
import type { CartItem } from '@/stores/cartStore'

export function DiscountInfoPanel({ item, baseTotal }: { item: CartItem; baseTotal: number }) {
    return (
        <div className="space-y-1 rounded-lg bg-muted p-3">
            <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">قیمت واحد:</span>
                <span>{formatPrice(item.sale_price)} تومان</span>
            </div>
            <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">تعداد:</span>
                <span>{formatWeightForUnit(item.cartQuantity, item.unit)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t pt-1 text-sm font-medium">
                <span>جمع کل:</span>
                <span>{formatPrice(baseTotal)} تومان</span>
            </div>
        </div>
    )
}
