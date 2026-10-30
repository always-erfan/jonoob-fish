import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { CartItem } from './CartItem'
import { useCartStore } from '@/stores/cartStore'
import { ShoppingCart, Trash2 } from 'lucide-react'

interface CartProps {
    onCheckout: () => void
}

export function Cart({ onCheckout }: CartProps) {
    const { items, totalAmount, clearCart } = useCartStore()

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    return (
        <Card className="flex-1 flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5" />
                        سبد خرید
                    </CardTitle>
                    {items.length > 0 && (
                        <Button variant="ghost" size="sm" onClick={clearCart}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
                {items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <ShoppingCart className="h-12 w-12 mb-2 opacity-20" />
                        <p className="text-sm">سبد خرید خالی است</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {items.map((item) => (
                            <CartItem key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </CardContent>
            <CardFooter className="flex-col gap-3 border-t pt-3">
                <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-medium">مجموع:</span>
                    <span className="text-2xl font-bold text-primary">{formatPrice(totalAmount)}</span>
                </div>
                <Button
                    className="w-full"
                    size="lg"
                    disabled={items.length === 0}
                    onClick={onCheckout}
                >
                    ثبت فاکتور
                </Button>
            </CardFooter>
        </Card>
    )
}