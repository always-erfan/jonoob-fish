import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CartItem } from './CartItem'
import { CustomerSelect } from './CustomerSelect'
import { useCartStore } from '@/stores/cartStore'
import type { Customer } from 'src/shared/types'
import { ShoppingCart, Trash2, UserRound, UserRoundPlus, Tag, ArrowLeft, UserRoundX } from 'lucide-react'

interface CartProps { onCheckout: () => void; customer: Customer | null; onCustomerChange: (customer: Customer | null) => void }
export function Cart({ onCheckout, customer, onCustomerChange }: CartProps) {
    const { items, totalAmount, subtotalAmount, totalDiscount, clearCart } = useCartStore()
    const [showCustomerSelect, setShowCustomerSelect] = useState(false)
    const formatPrice = (price: number) => new Intl.NumberFormat('fa-IR').format(price)

    return <>
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-white">
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary"><ShoppingCart className="h-4 w-4"/></div><h2 className="text-sm font-bold">سبد خرید</h2><Badge variant="secondary" className="h-5 min-w-5 justify-center px-1.5">{items.length}</Badge></div>
                {items.length > 0 && <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive" onClick={clearCart}><Trash2 className="h-3.5 w-3.5"/>خالی کردن</Button>}
            </div>
            <div className="shrink-0 border-b border-border p-3">
                <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground"><UserRound className="h-4 w-4"/></div>
                    <div className="min-w-0 flex-1"><p className="text-[10px] text-muted-foreground">مشتری فاکتور</p><p className="truncate text-xs font-semibold">{customer?.name || 'مشتری انتخاب نشده'}</p></div>
                    <Button variant="outline" size="sm" className="h-9 shrink-0 gap-1.5 px-3 text-xs" onClick={() => setShowCustomerSelect(true)}><UserRoundPlus className="h-3.5 w-3.5"/>{customer ? 'تغییر' : 'انتخاب'}</Button>
                    {customer && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" aria-label="حذف مشتری" onClick={() => onCustomerChange(null)}><UserRoundX className="h-4 w-4"/></Button>}
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {items.length === 0 ? <div className="flex h-full min-h-36 flex-col items-center justify-center text-center text-muted-foreground"><ShoppingCart className="mb-3 h-9 w-9 opacity-20"/><p className="text-sm font-medium">سبد خرید خالی است</p><p className="mt-1 text-[11px]">برای افزودن کالا، از فهرست محصولات انتخاب کنید</p></div> :
                    <div className="space-y-2">{items.map(item => <CartItem key={item.id} item={item}/>)}</div>}
            </div>
            <div className="shrink-0 space-y-3 border-t border-border bg-slate-50/70 p-4">
                <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground"><span>جمع جزء</span><span className="tabular-nums">{formatPrice(subtotalAmount)} تومان</span></div>
                    {totalDiscount > 0 && <div className="flex items-center justify-between text-destructive"><span className="flex items-center gap-1"><Tag className="h-3 w-3"/> تخفیف اقلام</span><span className="tabular-nums">−{formatPrice(totalDiscount)} تومان</span></div>}
                    <div className="flex items-end justify-between border-t border-dashed border-border pt-3"><span className="text-xs font-semibold">مبلغ قابل پرداخت</span><div className="text-left"><strong className="text-xl font-extrabold tracking-tight text-primary tabular-nums">{formatPrice(totalAmount)}</strong><span className="mr-1 text-[10px] text-muted-foreground">تومان</span></div></div>
                </div>
                <Button className="h-12 w-full justify-between px-4 text-sm font-bold shadow-sm" disabled={items.length === 0} onClick={onCheckout}><span>ادامه و ثبت پرداخت</span><span className="flex items-center gap-2"><span className="text-[10px] font-normal opacity-80">ثبت فاکتور</span><ArrowLeft className="h-4 w-4"/></span></Button>
                <p className="text-center text-[10px] text-muted-foreground">تخفیف هر کالا از همان ردیف قابل اعمال است</p>
            </div>
        </section>
        <CustomerSelect isOpen={showCustomerSelect} onClose={() => setShowCustomerSelect(false)} onSelect={onCustomerChange}/>
    </>
}
