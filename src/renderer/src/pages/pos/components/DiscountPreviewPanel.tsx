import { formatPrice } from '@/libs/format'

interface DiscountPreviewPanelProps {
    baseTotal: number
    previewDiscount: number
    previewTotal: number
}

export function DiscountPreviewPanel({ baseTotal, previewDiscount, previewTotal }: DiscountPreviewPanelProps) {
    return (
        <div className="space-y-1 rounded-lg bg-primary/10 p-3">
            <div className="flex justify-between text-sm"><span>جمع قبل تخفیف:</span><span>{formatPrice(baseTotal)} تومان</span></div>
            <div className="flex justify-between text-sm text-destructive"><span>تخفیف:</span><span>-{formatPrice(previewDiscount)} تومان</span></div>
            <div className="mt-1 flex justify-between border-t pt-1 text-sm font-bold"><span>مبلغ نهایی:</span><span className="text-primary">{formatPrice(previewTotal)} تومان</span></div>
        </div>
    )
}
