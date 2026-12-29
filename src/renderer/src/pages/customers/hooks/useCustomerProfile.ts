import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { customerService } from '@/services/customer.service'
import { invoiceService } from '@/services/invoice.service'
import { creditService } from '@/services/credit.service'
import type { Customer, Payment, Invoice, CreditInvoiceInfo, CustomerLedgerEntry } from 'src/shared/types'

export function useCustomerProfile() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [customer, setCustomer] = useState<Customer | null>(null)
    const [invoices, setInvoices] = useState<Invoice[]>([])
    const [payments, setPayments] = useState<Payment[]>([])
    const [creditInvoices, setCreditInvoices] = useState<CreditInvoiceInfo[]>([])
    const [ledger, setLedger] = useState<CustomerLedgerEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showSettlementModal, setShowSettlementModal] = useState(false)

    const loadCustomerData = async (customerId: number) => {
        setIsLoading(true)
        try {
            const customerData = await customerService.getById(customerId)
            if (!customerData) {
                toast.error('مشتری یافت نشد')
                navigate('/customers')
                return
            }
            setCustomer(customerData)
            const invoicesResult = await window.api.invoices.getAll()
            if (invoicesResult.success && invoicesResult.data) {
                setInvoices(invoicesResult.data
                    .filter((inv) => inv.customer_id === customerId)
                    .sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()))
            }
            const customerPayments = await invoiceService.getByCustomer(customerId)
            setPayments(customerPayments.sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()))
            setCreditInvoices(await creditService.getCreditInvoices(customerId))
            setLedger(await creditService.getCustomerLedger(customerId))
        } catch {
            toast.error('خطا در بارگذاری اطلاعات مشتری')
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        if (id) void loadCustomerData(Number(id))
    }, [id])

    const handleSettlementSuccess = () => {
        if (customer) void loadCustomerData(customer.id!)
    }

    return {
        navigate, customer, invoices, payments, creditInvoices, ledger, isLoading,
        showSettlementModal, setShowSettlementModal, handleSettlementSuccess
    }
}
