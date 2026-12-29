import { Button } from '@/components/ui/button'
import { formatNumber } from '@/libs/format'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ChecksPaginationProps {
    fromItem: number
    toItem: number
    total: number
    page: number
    totalPages: number
    onPageChange: (updater: (page: number) => number) => void
}

export function ChecksPagination(props: ChecksPaginationProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">نمایش {formatNumber(props.fromItem)} تا {formatNumber(props.toItem)} از {formatNumber(props.total)} چک</span>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={props.page <= 1} onClick={() => props.onPageChange((current) => Math.max(1, current - 1))}>
                    <ChevronRight className="ml-1 h-4 w-4" />قبلی
                </Button>
                <span className="text-muted-foreground">صفحه {formatNumber(props.page)} از {formatNumber(props.totalPages)}</span>
                <Button variant="outline" size="sm" disabled={props.page >= props.totalPages} onClick={() => props.onPageChange((current) => Math.min(props.totalPages, current + 1))}>
                    بعدی<ChevronLeft className="mr-1 h-4 w-4" />
                </Button>
            </div>
        </div>
    )
}
