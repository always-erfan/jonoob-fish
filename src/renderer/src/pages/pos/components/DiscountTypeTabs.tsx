import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatPrice } from '@/libs/format'
import { Calculator, Minus, Percent } from 'lucide-react'
import type { DiscountType } from '../discountUtils'

interface DiscountTypeTabsProps {
    type: DiscountType
    onTypeChange: (value: DiscountType) => void
    value: string
    onValueChange: (value: string) => void
    baseTotal: number
    previewDiscount: number
    previewTotal: number
}

function DiscountField({ id, label, baseTotal, value, onValueChange, hint }: {
    id: string; label: string; baseTotal: number; value: string; onValueChange: (value: string) => void; hint: string
}) {
    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor={id}>{label}</Label>
                <Input id={id} type="number" min="0" max={baseTotal} value={value} onChange={(e) => onValueChange(e.target.value)} autoFocus />
            </div>
            <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
    )
}

export function DiscountTypeTabs({ type, onTypeChange, value, onValueChange, baseTotal, previewDiscount, previewTotal }: DiscountTypeTabsProps) {
    return (
        <Tabs value={type} onValueChange={(v) => onTypeChange(v as DiscountType)}>
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="percent" className="flex items-center gap-1"><Percent className="h-4 w-4" />درصد</TabsTrigger>
                <TabsTrigger value="amount" className="flex items-center gap-1"><Minus className="h-4 w-4" />مبلغ</TabsTrigger>
                <TabsTrigger value="final" className="flex items-center gap-1"><Calculator className="h-4 w-4" />قیمت نهایی</TabsTrigger>
            </TabsList>
            <TabsContent value="percent">
                <DiscountField id="percent" label="درصد تخفیف" baseTotal={100} value={value} onValueChange={onValueChange} hint={`${value}% از ${formatPrice(baseTotal)} = ${formatPrice(previewDiscount)} تومان تخفیف`} />
            </TabsContent>
            <TabsContent value="amount">
                <DiscountField id="amount" label="مبلغ تخفیف (تومان)" baseTotal={baseTotal} value={value} onValueChange={onValueChange} hint={`${formatPrice(previewDiscount)} تومان از کل مبلغ کم می‌شود`} />
            </TabsContent>
            <TabsContent value="final">
                <DiscountField id="final" label="قیمت نهایی (تومان)" baseTotal={baseTotal} value={value} onValueChange={onValueChange} hint={`مبلغ نهایی ${formatPrice(previewTotal)} تومان خواهد شد (تخفیف: ${formatPrice(previewDiscount)})`} />
            </TabsContent>
        </Tabs>
    )
}
