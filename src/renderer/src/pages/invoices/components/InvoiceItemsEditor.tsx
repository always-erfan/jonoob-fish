import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { InfoRow } from '@/components/common/InfoRow'
import { formatPrice } from '@/libs/format'
import { Plus, Trash2 } from 'lucide-react'
import type { Product } from 'src/shared/types'
import type { InvoiceDetailState } from '../useInvoiceDetail'
import type { ParsedItem } from '../invoiceDetail.utils'

interface ItemRowProps {
    item: ParsedItem
    products: Product[]
    unit?: string
    onChangeProduct: (key: string, id: string) => void
    onChangeField: (key: string, field: 'quantity' | 'unit_price' | 'discount', value: string) => void
    onRemove: (key: string) => void
}

function InvoiceItemEditorRow({ item, products, unit, onChangeProduct, onChangeField, onRemove }: ItemRowProps) {
    const unitLabel = unit === 'kg' ? 'کیلو' : unit === 'gram' ? 'گرم' : 'عدد'
    return (
        <TableRow>
            <TableCell>
                <Select value={String(item.product_id)} onValueChange={(value) => onChangeProduct(item.key, value)}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {products.map((product) => (
                            <SelectItem key={product.id} value={String(product.id)}>
                                {product.name}{product.active === 0 ? ' (غیرفعال)' : ''}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-1">
                    <Input type="number" step="any" min="0" value={item.quantity} onChange={(e) => onChangeField(item.key, 'quantity', e.target.value)} className="h-9 w-24" />
                    <span className="text-xs text-muted-foreground">{unitLabel}</span>
                </div>
            </TableCell>
            <TableCell>
                <Input type="number" min="0" value={item.unit_price} onChange={(e) => onChangeField(item.key, 'unit_price', e.target.value)} className="h-9 w-28" />
            </TableCell>
            <TableCell>
                <Input type="number" min="0" value={item.discount} onChange={(e) => onChangeField(item.key, 'discount', e.target.value)} className="h-9 w-24" />
            </TableCell>
            <TableCell className="font-bold">{formatPrice(item.total)} تومان</TableCell>
            <TableCell>
                <Button variant="ghost" size="icon" className="text-destructive" title="حذف قلم" onClick={() => onRemove(item.key)}>
                    <Trash2 className="h-4 w-4" />
                </Button>
            </TableCell>
        </TableRow>
    )
}

export function InvoiceItemsEditor({ state }: { state: InvoiceDetailState }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                    <CardTitle className="text-lg">اقلام فاکتور</CardTitle>
                    <CardDescription>مقدار، قیمت واحد و تخفیف هر قلم را می‌توانید تغییر دهید</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={state.addItem}><Plus className="ml-2 h-4 w-4" />افزودن قلم</Button>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="min-w-[190px]">محصول</TableHead>
                                <TableHead className="min-w-[110px]">مقدار</TableHead>
                                <TableHead className="min-w-[130px]">قیمت واحد</TableHead>
                                <TableHead className="min-w-[120px]">تخفیف</TableHead>
                                <TableHead>جمع</TableHead>
                                <TableHead className="w-[60px]">حذف</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {state.parsedItems.length === 0 ? (
                                <TableRow><TableCell colSpan={6} className="py-6 text-center">قلمی برای این فاکتور ثبت نشده است</TableCell></TableRow>
                            ) : state.parsedItems.map((item) => (
                                <InvoiceItemEditorRow
                                    key={item.key}
                                    item={item}
                                    products={state.products}
                                    unit={state.getProductUnit(item.product_id)}
                                    onChangeProduct={state.changeItemProduct}
                                    onChangeField={state.changeItemField}
                                    onRemove={state.removeItem}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <div className="mt-4 flex flex-col items-end gap-1 text-sm">
                    <InfoRow label="جمع جزء:" value={`${formatPrice(state.editSubtotal)} تومان`} />
                    <InfoRow label="تخفیف:" value={`-${formatPrice(state.editDiscount)} تومان`} />
                    <div className="flex justify-between gap-8 border-t pt-2 text-base font-bold">
                        <span>مبلغ نهایی:</span><span className="text-primary">{formatPrice(state.editTotal)} تومان</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
