import { Button } from '@/components/ui/button'
import { formatPrice } from '@/libs/format'

interface ShiftsPaginationProps {
    page: number
    totalPages: number
    fromItem: number
    toItem: number
    total: number
    isLoading: boolean
    onPageChange: (page: number) => void
}

export function ShiftsPagination({
    page,
    totalPages,
    fromItem,
    toItem,
    total,
    isLoading,
    onPageChange,
}: ShiftsPaginationProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <div className="text-sm text-muted-foreground">
                نمایش {formatPrice(fromItem)} تا {formatPrice(toItem)} از {formatPrice(total)} شیفت
            </div>
            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(1)}
                    disabled={page <= 1 || isLoading}
                >
                    اول
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(Math.max(1, page - 1))}
                    disabled={page <= 1 || isLoading}
                >
                    قبلی
                </Button>
                <span className="px-2 text-sm text-muted-foreground">
                    صفحه {formatPrice(page)} از {formatPrice(totalPages)}
                </span>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages || isLoading}
                >
                    بعدی
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(totalPages)}
                    disabled={page >= totalPages || isLoading}
                >
                    آخر
                </Button>
            </div>
        </div>
    )
}
