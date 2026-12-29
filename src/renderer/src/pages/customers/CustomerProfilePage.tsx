import { SettlementModal } from './SettlementModal'
import { useCustomerProfile } from './hooks/useCustomerProfile'
import { CustomerProfileHeader } from './components/CustomerProfileHeader'
import { CustomerProfileSummary } from './components/CustomerProfileSummary'
import { CustomerProfileTabs } from './components/CustomerProfileTabs'

export function CustomerProfilePage() {
    const p = useCustomerProfile()
    if (p.isLoading) {
        return <div className="flex items-center justify-center py-12"><p className="text-muted-foreground">در حال بارگذاری...</p></div>
    }
    if (!p.customer) return null
    const customer = p.customer
    const totalPaid = p.payments.reduce((sum, payment) => sum + payment.amount, 0)
    const totalOutstanding = p.creditInvoices.reduce((sum, invoice) => sum + invoice.remaining, 0)
    return (
        <div className="space-y-6">
            <CustomerProfileHeader customer={customer} onBack={() => p.navigate('/customers')} onSettle={() => p.setShowSettlementModal(true)} />
            <CustomerProfileSummary
                customer={customer}
                totalInvoices={p.invoices.length}
                totalPaid={totalPaid}
                openInvoices={p.creditInvoices.length}
                totalOutstanding={totalOutstanding}
            />
            <CustomerProfileTabs
                invoices={p.invoices}
                creditInvoices={p.creditInvoices}
                payments={p.payments}
                ledger={p.ledger}
                onOpenInvoice={(id) => p.navigate(`/invoices/${id}`)}
            />
            <SettlementModal
                isOpen={p.showSettlementModal}
                onClose={() => p.setShowSettlementModal(false)}
                customerId={customer.id!}
                customerName={customer.name}
                onSuccess={p.handleSettlementSuccess}
            />
        </div>
    )
}
