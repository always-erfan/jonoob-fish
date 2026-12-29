import { Badge } from '@/components/ui/badge'
import type { CheckStatus } from 'src/shared/types'
import { checkStatusLabels } from '../checkUtils'

export function CheckStatusBadge({ status }: { status: CheckStatus }) {
    if (status === 'cleared') return <Badge variant="default">{checkStatusLabels[status]}</Badge>
    if (status === 'bounced') return <Badge variant="destructive">{checkStatusLabels[status]}</Badge>
    return <Badge variant="secondary">{checkStatusLabels[status]}</Badge>
}
