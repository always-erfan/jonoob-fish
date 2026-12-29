import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/common/EmptyState'
import { Clock, DollarSign, Lock } from 'lucide-react'
import { formatDateTime, formatPrice } from '@/libs/format'
import type { Shift } from 'src/shared/types'

interface CurrentShiftCardProps {
    currentShift: Shift | null
    onCloseShift: () => void
}

export function CurrentShiftCard({ currentShift, onCloseShift }: CurrentShiftCardProps) {
    if (!currentShift) {
        return (
            <Card>
                <CardContent className="py-8 text-center">
                    <EmptyState
                        compact
                        icon={<Clock className="h-6 w-6" />}
                        title="هیچ شیفت بازی وجود ندارد"
                    />
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5" />
                            شیفت فعلی
                        </CardTitle>
                        <CardDescription>
                            شیفت {currentShift.type === 'morning' ? 'صبح' : 'عصر'} - باز شده در{' '}
                            {formatDateTime(currentShift.start_time)}
                        </CardDescription>
                    </div>
                    <Badge variant="default">باز</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">موجودی اولیه:</span>
                            <span className="font-bold">
                                {formatPrice(currentShift.opening_cash)} تومان
                            </span>
                        </div>
                    </div>
                    <Button variant="destructive" onClick={onCloseShift}>
                        <Lock className="ml-2 h-4 w-4" />
                        بستن شیفت
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
