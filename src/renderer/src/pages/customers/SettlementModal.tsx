import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useSettlementModal } from './hooks/useSettlementModal'
import { SettlementInvoiceList } from './components/SettlementInvoiceList'
import { SettlementPaymentFields } from './components/SettlementPaymentFields'

interface SettlementModalProps {
    isOpen: boolean
    onClose: () => void
    customerId: number
    customerName: string
    onSuccess: () => void
}

export function SettlementModal({ isOpen, onClose, customerId, customerName, onSuccess }: SettlementModalProps) {
    const state = useSettlementModal({ isOpen, customerId, onSuccess, onClose })
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>تسویه نسیه - {customerName}</DialogTitle>
                    <DialogDescription>فاکتورهای بدهکار را انتخاب، روش پرداخت را مشخص و مبلغ را وارد کنید</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <SettlementInvoiceList
                        invoices={state.invoices}
                        selectedIds={state.selectedInvoiceIds}
                        onSelectAll={state.handleSelectAll}
                        onSelectInvoice={state.handleSelectInvoice}
                    />
                    <SettlementPaymentFields state={state} />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={state.isProcessing}>انصراف</Button>
                    <Button onClick={state.handleSubmit} disabled={state.isProcessing || state.amount <= 0 || state.invoices.length === 0} className="bg-green-600 hover:bg-green-700">
                        {state.isProcessing ? 'در حال ثبت...' : 'ثبت پرداخت'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
