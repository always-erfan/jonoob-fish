import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { SaleType } from 'src/shared/types'
import type { InvoiceDetailState } from '../useInvoiceDetail'

export function InvoiceInfoEditor({ state }: { state: InvoiceDetailState }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">اطلاعات فاکتور</CardTitle>
                <CardDescription>مشتری، نوع فروش و توضیحات فاکتور را ویرایش کنید</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                    <Label htmlFor="invoice-customer">مشتری</Label>
                    <Select value={state.customerId} onValueChange={state.setCustomerId}>
                        <SelectTrigger id="invoice-customer"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">بدون مشتری</SelectItem>
                            {state.customers.map((customer) => (
                                <SelectItem key={customer.id} value={String(customer.id)}>
                                    {customer.name}{customer.phone ? ` - ${customer.phone}` : ''}{customer.active === 0 ? ' (غیرفعال)' : ''}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="invoice-sale-type">نوع فروش</Label>
                    <Select value={state.saleType} onValueChange={(value) => state.setSaleType(value as SaleType)}>
                        <SelectTrigger id="invoice-sale-type"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="normal">عادی</SelectItem>
                            <SelectItem value="miscellaneous">متفرقه</SelectItem>
                            <SelectItem value="non_printed">بدون پرینت</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2 md:col-span-3">
                    <Label htmlFor="invoice-notes">توضیحات</Label>
                    <Textarea id="invoice-notes" value={state.notes} onChange={(e) => state.setNotes(e.target.value)} rows={2} />
                </div>
            </CardContent>
        </Card>
    )
}
