import { Button } from '@/components/ui/button'
import { ArrowRight, Edit, Save, Trash2, X } from 'lucide-react'
import type { InvoiceDetail } from 'src/shared/types'
import type { InvoiceDetailState } from '../useInvoiceDetail'
import { InvoiceStatusBadge } from './InvoiceStatusBadge'

interface InvoiceDetailHeaderProps {
    invoice: InvoiceDetail['invoice']
    state: InvoiceDetailState
}

export function InvoiceDetailHeader({ invoice, state }: InvoiceDetailHeaderProps) {
    const { editMode, isSaving, isDeleting, navigate } = state
    const canEdit = invoice.status !== 'voided'
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => navigate('/invoices')}>
                    <ArrowRight className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold">
                        فاکتور <span className="font-mono">{invoice.invoice_number}</span>
                        <InvoiceStatusBadge status={invoice.status} />
                    </h1>
                    <p className="text-sm text-muted-foreground">جزئیات کامل اقلام، پرداخت‌ها و اطلاعات فاکتور</p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                {editMode ? (
                    <>
                        <Button variant="outline" onClick={state.cancelEdit} disabled={isSaving}>
                            <X className="ml-2 h-4 w-4" />انصراف
                        </Button>
                        <Button onClick={() => void state.save()} disabled={isSaving}>
                            <Save className="ml-2 h-4 w-4" />
                            {isSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                        </Button>
                    </>
                ) : (
                    <>
                        {canEdit && (
                            <Button onClick={state.startEdit}>
                                <Edit className="ml-2 h-4 w-4" />ویرایش فاکتور
                            </Button>
                        )}
                        <Button variant="destructive" onClick={() => state.setDeleteDialogOpen(true)} disabled={isDeleting}>
                            <Trash2 className="ml-2 h-4 w-4" />حذف فاکتور
                        </Button>
                    </>
                )}
            </div>
        </div>
    )
}
