import { Button } from '@/components/ui/button'
import { formatNumber } from '@/libs/format'

interface InvoicePaginationProps {
    page: number
    pageSize: number
    total: number
    totalPages: number
    isLoading: boolean
    onPageChange: (page: number) => void
}

export function InvoicePagination({ page, pageSize, total, totalPages, isLoading, onPageChange }: InvoicePaginationProps) {
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <div className="text-sm text-muted-foreground">
                نمایش {formatNumber(fromItem)} تا {formatNumber(toItem)} از {formatNumber(total)} فاکتور
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onPageChange(1)} disabled={page <= 1 || isLoading}>اول</Button>
                <Button variant="outline" size="sm" onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page <= 1 || isLoading}>قبلی</Button>
                <span className="px-2 text-sm text-muted-foreground">صفحه {formatNumber(page)} از {formatNumber(totalPages)}</span>
                <Button variant="outline" size="sm" onClick={() => onPageChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages || isLoading}>بعدی</Button>
                <Button variant="outline" size="sm" onClick={() => onPageChange(totalPages)} disabled={page >= totalPages || isLoading}>آخر</Button>
            </div>
        </div>
    )
}
