import { useState } from 'react'
import { ProductGrid } from './ProductGrid'
import { Cart } from './Cart'
import { ScaleDisplay } from './ScaleDisplay'
import { PaymentModal } from './PaymentModal'
import { useCartStore } from '@/stores/cartStore'
import { useScaleStore } from '@/stores/scaleStore'
import { scaleService } from '@/services/scale.service'
import { useEffect } from 'react'
import { logger } from '@/utils/logger'

export function POSPage() {
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const clearCart = useCartStore((state) => state.clearCart)
    const { setScaleStatus, setWeight } = useScaleStore()

    useEffect(() => {
        // Connect to scale on mount
        scaleService.connect().then((success) => {
            if (success) {
                logger.success('Scale connected successfully')
            }
        })

        // Listen to weight changes
        scaleService.onWeightChange((data) => {
            setWeight(data.weight, data.stable)
        })

        // Listen to status changes
        scaleService.onStatusChange((status) => {
            setScaleStatus(status)
        })

        // Cleanup on unmount
        return () => {
            scaleService.removeAllListeners()
        }
    }, [setScaleStatus, setWeight])

    const handleCheckout = () => {
        setShowPaymentModal(true)
    }

    const handlePaymentComplete = () => {
        clearCart()
        setShowPaymentModal(false)
    }

    return (
        <div className="flex h-full gap-4">
            {/* Left Side: Products */}
            <div className="flex-1 flex flex-col">
                <ProductGrid />
            </div>

            {/* Right Side: Cart & Scale */}
            <div className="w-[400px] flex flex-col gap-4">
                <ScaleDisplay />
                <Cart onCheckout={handleCheckout} />
            </div>

            {/* Payment Modal */}
            {showPaymentModal && (
                <PaymentModal
                    isOpen={showPaymentModal}
                    onClose={() => setShowPaymentModal(false)}
                    onComplete={handlePaymentComplete}
                />
            )}
        </div>
    )
}