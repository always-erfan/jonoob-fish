import { Activity } from 'lucide-react'
import { formatDateTime } from '@/libs/format'
import type { ShiftDetailActivityLog } from 'src/shared/types'
import { activityActionLabels } from '../helpers'

function ActivityLogItem({ log }: { log: ShiftDetailActivityLog }) {
    return (
        <div className="flex gap-3 rounded-xl border bg-card p-4">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                        {activityActionLabels[log.action] ?? log.action}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {log.created_at ? formatDateTime(log.created_at) : ''}
                    </span>
                </div>
                {log.details && (
                    <p className="mt-1 break-words text-sm text-muted-foreground">{log.details}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                    کاربر: {log.user_name || 'نامشخص'}
                </p>
            </div>
        </div>
    )
}

export function ActivityTab({ logs }: { logs: ShiftDetailActivityLog[] }) {
    if (logs.length === 0) {
        return (
            <div className="rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                <Activity className="mx-auto mb-3 h-8 w-8 opacity-50" />
                رویدادی برای این شیفت ثبت نشده است
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {logs.map((log) => (
                <ActivityLogItem key={log.id} log={log} />
            ))}
        </div>
    )
}
