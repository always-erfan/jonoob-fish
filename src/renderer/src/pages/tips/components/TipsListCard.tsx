import { Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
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
import type { Tip, TipStatus } from 'src/shared/types'
import { TIP_METHOD_LABELS, TIP_STATUS_LABELS } from '../constants'
import { useTips } from '../context/TipsContext'

function getStatusVariant(status?: TipStatus): 'secondary' | 'outline' | 'default' {
    if (status === 'paid') return 'secondary'
    if (status === 'partial') return 'outline'
    return 'default'
}

export function TipsListCard() {
    const { overview } = useTips()
    const tips = overview?.tips ?? []

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="h-5 w-5" />
                    انعام‌های ثبت‌شده
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>زمان</TableHead>
                                <TableHead>کارمند</TableHead>
                                <TableHead>فاکتور</TableHead>
                                <TableHead>مبلغ</TableHead>
                                <TableHead>روش</TableHead>
                                <TableHead>مانده</TableHead>
                                <TableHead>وضعیت</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tips.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        هنوز انعامی ثبت نشده است
                                    </TableCell>
                                </TableRow>
                            ) : (
                                tips.map((tip) => <TipRow key={tip.id} tip={tip} />)
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}

function TipRow({ tip }: { tip: Tip }) {
    const methodLabel = TIP_METHOD_LABELS[tip.method] ?? tip.method
    const bankLabel = tip.method === 'card' && tip.bank_name ? ` (${tip.bank_name})` : ''

    return (
        <TableRow>
            <TableCell className="text-xs">{formatDateTime(tip.created_at)}</TableCell>
            <TableCell className="font-medium">{tip.employee_name}</TableCell>
            <TableCell className="text-xs">{tip.invoice_number ?? '-'}</TableCell>
            <TableCell>{formatPrice(tip.amount)}</TableCell>
            <TableCell className="text-xs">
                {methodLabel}
                {bankLabel}
            </TableCell>
            <TableCell>{formatPrice(tip.remaining_amount ?? 0)}</TableCell>
            <TableCell>
                <Badge variant={getStatusVariant(tip.status)}>
                    {TIP_STATUS_LABELS[tip.status ?? 'unpaid'] ?? tip.status}
                </Badge>
            </TableCell>
        </TableRow>
    )
}
