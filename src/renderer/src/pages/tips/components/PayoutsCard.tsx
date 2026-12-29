import { HandCoins } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatPrice } from '@/libs/format'
import type { TipPayout } from 'src/shared/types'
import { useTips } from '../context/TipsContext'

export function PayoutsCard() {
    const { overview } = useTips()
    const payouts = overview?.payouts ?? []

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <HandCoins className="h-5 w-5" />
                    سابقه پرداخت انعام
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>زمان</TableHead>
                                <TableHead>کارمند</TableHead>
                                <TableHead>مبلغ</TableHead>
                                <TableHead>منبع</TableHead>
                                <TableHead>توضیحات</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payouts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">
                                        هنوز پرداخت انعامی ثبت نشده است
                                    </TableCell>
                                </TableRow>
                            ) : (
                                payouts.map((payout) => (
                                    <PayoutRow key={payout.id} payout={payout} />
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}

function PayoutRow({ payout }: { payout: TipPayout }) {
    return (
        <TableRow>
            <TableCell className="text-xs">{formatDateTime(payout.created_at)}</TableCell>
            <TableCell className="font-medium">{payout.employee_name}</TableCell>
            <TableCell>{formatPrice(payout.amount)} تومان</TableCell>
            <TableCell className="text-xs">
                {payout.tip_shift_id !== payout.shift_id ? (
                    <span className="text-amber-700">نسیه از انعام قبل</span>
                ) : (
                    'انعام همین شیفت'
                )}
                {payout.invoice_number ? ` • ${payout.invoice_number}` : ''}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
                {payout.note || '-'}
            </TableCell>
        </TableRow>
    )
}
