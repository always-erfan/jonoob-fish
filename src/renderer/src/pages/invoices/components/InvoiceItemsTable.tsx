import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice, formatQuantity } from '@/libs/format'
import { Package } from 'lucide-react'
import type { InvoiceDetail } from 'src/shared/types'

export function InvoiceItemsTable({ detail }: { detail: InvoiceDetail }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><Package className="h-5 w-5" />اقلام فاکتور</CardTitle>
                <CardDescription>{formatPrice(detail.items.length)} قلم در این فاکتور ثبت شده است</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>محصول</TableHead><TableHead>مقدار</TableHead><TableHead>قیمت واحد</TableHead><TableHead>تخفیف</TableHead><TableHead>جمع</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {detail.items.length === 0 ? (
                                <TableRow><TableCell colSpan={5} className="py-8 text-center">قلمی برای این فاکتور ثبت نشده است</TableCell></TableRow>
                            ) : detail.items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.product_name}</TableCell>
                                    <TableCell>{formatQuantity(item.quantity)}</TableCell>
                                    <TableCell>{formatPrice(item.unit_price)} تومان</TableCell>
                                    <TableCell className={item.discount > 0 ? 'text-destructive' : 'text-muted-foreground'}>
                                        {item.discount > 0 ? `-${formatPrice(item.discount)}` : '-'}
                                    </TableCell>
                                    <TableCell className="font-bold">{formatPrice(item.total)} تومان</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}
