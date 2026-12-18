import { useState, useEffect } from 'react'
import { ProductGrid } from './ProductGrid'
import { Cart } from './Cart'
import { ScaleDisplay } from './ScaleDisplay'
import { PaymentModal } from './PaymentModal'
import { QuickCheckout } from './QuickCheckout'
import { useCartStore } from '@/stores/cartStore'
import { useScaleStore } from '@/stores/scaleStore'
import { scaleService } from '@/services/scale.service'
import { logger } from '@/utils/logger'
import type { Customer } from 'src/shared/types'
import { ShoppingBasket, Keyboard } from 'lucide-react'

export function POSPage() {
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [customer, setCustomer] = useState<Customer | null>(null)
    const clearCart = useCartStore((state) => state.clearCart)
    const itemCount = useCartStore((state) => state.items.length)
    const { setScaleStatus, setWeight } = useScaleStore()

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if (event.key === 'F8' && itemCount > 0) {
                event.preventDefault()
                setShowPaymentModal(true)
            }
        }
        window.addEventListener('keydown', handleShortcut)
        return () => window.removeEventListener('keydown', handleShortcut)
    }, [itemCount])

    useEffect(() => {
        scaleService.connect().then((success) => { if (success) logger.success('Scale connected successfully') })
        scaleService.onWeightChange((data) => setWeight(data.weight, data.stable))
        scaleService.onStatusChange((status) => setScaleStatus(status))
        return () => { scaleService.removeAllListeners() }
    }, [setScaleStatus, setWeight])

    const handlePaymentComplete = () => {
        clearCart()
        setCustomer(null)
        setShowPaymentModal(false)
    }

    const handleQuickCheckoutComplete = () => {
        clearCart()
        setCustomer(null)
    }

    return (
        <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto xl:overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShoppingBasket className="h-5 w-5"/></div>
                    <div><h1 className="text-base font-bold">صندوق فروش</h1><p className="text-[11px] text-muted-foreground">ثبت سریع سفارش و پرداخت</p></div>
                </div>
                <div className="hidden items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-[11px] text-muted-foreground lg:flex"><Keyboard className="h-3.5 w-3.5"/> F8 ثبت پرداخت</div>
                <div className="rounded-lg bg-white px-3 py-2 text-xs font-medium text-muted-foreground shadow-sm">{new Intl.NumberFormat('fa-IR').format(itemCount)} قلم در سبد</div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 xl:flex-row">
                <section className="flex min-h-[260px] min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-white p-3 md:p-4">
                    <ProductGrid />
                    <QuickCheckout customer={customer} onComplete={handleQuickCheckoutComplete} />
                </section>
                <aside className="flex min-h-[350px] w-full shrink-0 flex-col gap-3 xl:w-[390px] 2xl:w-[420px]">
                    <ScaleDisplay />
                    <Cart onCheckout={() => setShowPaymentModal(true)} customer={customer} onCustomerChange={setCustomer}/>
                </aside>
            </div>
            {showPaymentModal && <PaymentModal isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} onComplete={handlePaymentComplete} initialCustomer={customer} onCustomerChange={setCustomer}/>}
        </div>
    )
}
