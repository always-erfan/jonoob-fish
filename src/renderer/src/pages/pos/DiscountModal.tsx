import { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Percent, Minus, Calculator } from 'lucide-react'
import { formatWeightForUnit } from '@/utils/weight'
import type { CartItem } from '@/stores/cartStore'

interface DiscountModalProps {
    isOpen: boolean
    onClose: () => void
    onApply: (discount: number) => void
    item: CartItem
}

export function DiscountModal({ isOpen, onClose, onApply, item }: DiscountModalProps) {
    const [discountType, setDiscountType] = useState<'percent' | 'amount' | 'final'>('percent')
    const [value, setValue] = useState<string>('')

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const baseTotal = item.sale_price * item.cartQuantity
    const currentDiscount = item.discount

    const calculateDiscount = (): number => {
        const numValue = parseFloat(value) || 0

        switch (discountType) {
            case 'percent':
                return Math.min(baseTotal * (numValue / 100), baseTotal)
            case 'amount':
                return Math.min(numValue, baseTotal)
            case 'final':
                return Math.max(0, baseTotal - numValue)
            default:
                return 0
        }
    }

    const handleApply = () => {
        const discount = calculateDiscount()
        onApply(discount)
        onClose()
    }

    const handleClear = () => {
        onApply(0)
        onClose()
    }

    const previewDiscount = calculateDiscount()
    const previewTotal = baseTotal - previewDiscount

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>تخفیف برای {item.name}</DialogTitle>
                    <DialogDescription>
                        نوع تخفیف را انتخاب و مقدار آن را وارد کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Current Info */}
                    <div className="bg-muted p-3 rounded-lg space-y-1">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">قیمت واحد:</span>
                            <span>{formatPrice(item.sale_price)} تومان</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">تعداد:</span>
                            <span>{formatWeightForUnit(item.cartQuantity, item.unit)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-medium border-t pt-1 mt-1">
                            <span>جمع کل:</span>
                            <span>{formatPrice(baseTotal)} تومان</span>
                        </div>
                    </div>

                    {/* Discount Type Tabs */}
                    <Tabs value={discountType} onValueChange={(v) => setDiscountType(v as any)}>
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="percent" className="flex items-center gap-1">
                                <Percent className="w-4 h-4" />
                                درصد
                            </TabsTrigger>
                            <TabsTrigger value="amount" className="flex items-center gap-1">
                                <Minus className="w-4 h-4" />
                                مبلغ
                            </TabsTrigger>
                            <TabsTrigger value="final" className="flex items-center gap-1">
                                <Calculator className="w-4 h-4" />
                                قیمت نهایی
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="percent" className="space-y-3">
                            <div className="space-y-2">
                                <Label htmlFor="percent">درصد تخفیف</Label>
                                <Input
                                    id="percent"
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="مثلاً 10"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {value}% از {formatPrice(baseTotal)} = {formatPrice(previewDiscount)} تومان تخفیف
                            </p>
                        </TabsContent>

                        <TabsContent value="amount" className="space-y-3">
                            <div className="space-y-2">
                                <Label htmlFor="amount">مبلغ تخفیف (تومان)</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    min="0"
                                    max={baseTotal}
                                    placeholder="مثلاً 5000"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {formatPrice(previewDiscount)} تومان از کل مبلغ کم می‌شود
                            </p>
                        </TabsContent>

                        <TabsContent value="final" className="space-y-3">
                            <div className="space-y-2">
                                <Label htmlFor="final">قیمت نهایی (تومان)</Label>
                                <Input
                                    id="final"
                                    type="number"
                                    min="0"
                                    max={baseTotal}
                                    placeholder="مثلاً 15000"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                مبلغ نهایی {formatPrice(previewTotal)} تومان خواهد شد (تخفیف: {formatPrice(previewDiscount)})
                            </p>
                        </TabsContent>
                    </Tabs>

                    {/* Preview */}
                    {value && (
                        <div className="bg-primary/10 p-3 rounded-lg space-y-1">
                            <div className="flex justify-between text-sm">
                                <span>جمع قبل تخفیف:</span>
                                <span>{formatPrice(baseTotal)} تومان</span>
                            </div>
                            <div className="flex justify-between text-sm text-destructive">
                                <span>تخفیف:</span>
                                <span>-{formatPrice(previewDiscount)} تومان</span>
                            </div>
                            <div className="flex justify-between text-sm font-bold border-t pt-1 mt-1">
                                <span>مبلغ نهایی:</span>
                                <span className="text-primary">{formatPrice(previewTotal)} تومان</span>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="gap-2">
                    {currentDiscount > 0 && (
                        <Button variant="outline" onClick={handleClear}>
                            حذف تخفیف
                        </Button>
                    )}
                    <Button variant="outline" onClick={onClose}>
                        انصراف
                    </Button>
                    <Button onClick={handleApply} disabled={!value || previewDiscount < 0}>
                        اعمال تخفیف
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}