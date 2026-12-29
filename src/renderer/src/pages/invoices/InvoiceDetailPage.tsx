import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ArrowRight } from 'lucide-react'
import { InvoiceDetailHeader } from './components/InvoiceDetailHeader'
import { InvoiceEditView } from './components/InvoiceEditView'
import { InvoiceView } from './components/InvoiceView'
import { useInvoiceDetail } from './useInvoiceDetail'

export function InvoiceDetailPage() {
    const state = useInvoiceDetail()
    if (state.isLoading) {
        return <Card><CardContent className="py-12 text-center text-muted-foreground">در حال بارگذاری فاکتور...</CardContent></Card>
    }
    if (state.notFound || !state.detail) {
        return (
            <div className="space-y-4">
                <Button variant="outline" onClick={() => state.navigate('/invoices')}>
                    <ArrowRight className="ml-2 h-4 w-4" />بازگشت به لیست فاکتورها
                </Button>
                <Card><CardContent className="py-12 text-center text-muted-foreground">فاکتور مورد نظر یافت نشد</CardContent></Card>
            </div>
        )
    }
    const invoice = state.detail.invoice
    return (
        <div className="space-y-6">
            <InvoiceDetailHeader invoice={invoice} state={state} />
            {state.editMode ? <InvoiceEditView state={state} /> : <InvoiceView detail={state.detail} />}
            <ConfirmDialog
                open={state.deleteDialogOpen}
                onOpenChange={state.setDeleteDialogOpen}
                title={`حذف فاکتور ${invoice.invoice_number}؟`}
                description="فاکتور به‌طور کامل حذف می‌شود و قابل بازگشت نیست. موجودی کالا، پرداخت‌ها، چک‌های در انتظار وصول، نسیه مشتری و انعام‌های مرتبط نیز به‌صورت خودکار اصلاح می‌شوند."
                confirmLabel={state.isDeleting ? 'در حال حذف...' : 'حذف فاکتور'}
                onConfirm={state.remove}
                loading={state.isDeleting}
            />
        </div>
    )
}
