import { Button } from '@/components/ui/button'
import { formatNumber } from '@/libs/format'

interface CustomersPaginationProps {
    page: number
    pageSize: number
    total: number
    totalPages: number
    isLoading: boolean
    onPageChange: (updater: (page: number) => number) => void
}

export function CustomersPagination(props: CustomersPaginationProps) {
    const fromItem = props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1
    const toItem = Math.min(props.page * props.pageSize, props.total)
    const setPage = props.onPageChange
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <div className="text-sm text-muted-foreground">نمایش {formatNumber(fromItem)} تا {formatNumber(toItem)} از {formatNumber(props.total)} مشتری</div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(() => 1)} disabled={props.page <= 1 || props.isLoading}>اول</Button>
                <Button variant="outline" size="sm" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={props.page <= 1 || props.isLoading}>قبلی</Button>
                <span className="px-2 text-sm text-muted-foreground">صفحه {formatNumber(props.page)} از {formatNumber(props.totalPages)}</span>
                <Button variant="outline" size="sm" onClick={() => setPage((prev) => Math.min(props.totalPages, prev + 1))} disabled={props.page >= props.totalPages || props.isLoading}>بعدی</Button>
                <Button variant="outline" size="sm" onClick={() => setPage(() => props.totalPages)} disabled={props.page >= props.totalPages || props.isLoading}>آخر</Button>
            </div>
        </div>
    )
}
