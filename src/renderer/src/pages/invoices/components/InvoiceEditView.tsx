import { InvoiceInfoEditor } from './InvoiceInfoEditor'
import { InvoiceItemsEditor } from './InvoiceItemsEditor'
import { InvoicePaymentsEditor } from './InvoicePaymentsEditor'
import type { InvoiceDetailState } from '../useInvoiceDetail'

export function InvoiceEditView({ state }: { state: InvoiceDetailState }) {
    return (
        <div className="space-y-6">
            <InvoiceInfoEditor state={state} />
            <InvoiceItemsEditor state={state} />
            {state.detail?.invoice.status === 'completed' && <InvoicePaymentsEditor state={state} />}
        </div>
    )
}
