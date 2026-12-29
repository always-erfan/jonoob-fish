import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { CartItem } from '@/stores/cartStore'
import { calculateDiscount, getCartBaseTotal, type DiscountType } from './discountUtils'
import { DiscountInfoPanel } from './components/DiscountInfoPanel'
import { DiscountTypeTabs } from './components/DiscountTypeTabs'
import { DiscountPreviewPanel } from './components/DiscountPreviewPanel'

interface DiscountModalProps {
    isOpen: boolean
    onClose: () => void
    onApply: (discount: number) => void
    item: CartItem
}

export function DiscountModal({ isOpen, onClose, onApply, item }: DiscountModalProps) {
    const [discountType, setDiscountType] = useState<DiscountType>('percent')
    const [value, setValue] = useState('')
    const baseTotal = getCartBaseTotal(item)
    const previewDiscount = calculateDiscount(baseTotal, discountType, value)
    const previewTotal = baseTotal - previewDiscount
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>تخفیف برای {item.name}</DialogTitle>
                    <DialogDescription>نوع تخفیف را انتخاب و مقدار آن را وارد کنید</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <DiscountInfoPanel item={item} baseTotal={baseTotal} />
                    <DiscountTypeTabs
                        type={discountType}
                        onTypeChange={setDiscountType}
                        value={value}
                        onValueChange={setValue}
                        baseTotal={baseTotal}
                        previewDiscount={previewDiscount}
                        previewTotal={previewTotal}
                    />
                    {value && <DiscountPreviewPanel baseTotal={baseTotal} previewDiscount={previewDiscount} previewTotal={previewTotal} />}
                </div>
                <DialogFooter className="gap-2">
                    {item.discount > 0 && <Button variant="outline" onClick={() => { onApply(0); onClose() }}>حذف تخفیف</Button>}
                    <Button variant="outline" onClick={onClose}>انصراف</Button>
                    <Button onClick={() => { onApply(previewDiscount); onClose() }} disabled={!value || previewDiscount < 0}>اعمال تخفیف</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
