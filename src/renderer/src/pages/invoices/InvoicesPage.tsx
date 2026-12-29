import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatPrice } from '@/libs/format'
import { FileText } from 'lucide-react'
import { InvoiceFilters } from './components/InvoiceFilters'
import { InvoicePagination } from './components/InvoicePagination'
import { InvoicesTable } from './components/InvoicesTable'
import { useInvoicesList } from './useInvoicesList'

export function InvoicesPage() {
    const state = useInvoicesList()
    return (
        <div className="space-y-6">
            <PageHeader
                title="فاکتورها"
                description="مشاهده، جستجو و مدیریت فاکتورهای فروش"
                icon={<FileText className="h-5 w-5" />}
            />
            <InvoiceFilters state={state} />
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">
                        لیست فاکتورها
                        <span className="mr-2 text-sm font-normal text-muted-foreground">
                            ({formatPrice(state.total)} فاکتور)
                        </span>
                    </h2>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">تعداد در صفحه:</span>
                        <Select value={String(state.pageSize)} onValueChange={state.handlePageSizeChange}>
                            <SelectTrigger className="h-9 w-[88px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {[10, 20, 50].map((size) => (
                                    <SelectItem key={size} value={String(size)}>{formatPrice(size)}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="data-table-shell">
                    <InvoicesTable
                        invoices={state.invoices}
                        isLoading={state.isLoading}
                        onDelete={state.setInvoiceToDelete}
                    />
                    <InvoicePagination
                        page={state.page}
                        pageSize={state.pageSize}
                        total={state.total}
                        totalPages={state.totalPages}
                        isLoading={state.isLoading}
                        onPageChange={state.setPage}
                    />
                </div>
            </div>
            <ConfirmDialog
                open={Boolean(state.invoiceToDelete)}
                onOpenChange={(open) => { if (!open && !state.isDeleting) state.setInvoiceToDelete(null) }}
                title={`حذف فاکتور ${state.invoiceToDelete?.invoice_number ?? ''}؟`}
                description="فاکتور به‌طور کامل حذف می‌شود و قابل بازگشت نیست. موجودی کالا، پرداخت‌ها، چک‌های در انتظار وصول، نسیه مشتری و انعام‌های مرتبط نیز به‌صورت خودکار اصلاح می‌شوند."
                confirmLabel={state.isDeleting ? 'در حال حذف...' : 'حذف فاکتور'}
                onConfirm={state.handleDeleteInvoice}
                loading={state.isDeleting}
            />
        </div>
    )
}
