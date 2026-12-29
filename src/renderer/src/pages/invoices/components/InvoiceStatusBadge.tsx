import { Badge } from '@/components/ui/badge'
import type { InvoiceStatus } from 'src/shared/types'

export const statusLabels: Record<string, string> = {
    draft: 'پیش‌نویس',
    completed: 'تکمیل‌شده',
    voided: 'باطل‌شده'
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
    if (status === 'completed') {
        return <Badge variant="default">{statusLabels[status]}</Badge>
    }
    if (status === 'voided') {
        return <Badge variant="destructive">{statusLabels[status]}</Badge>
    }
    return <Badge variant="secondary">{statusLabels[status]}</Badge>
}
