import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { invoiceService } from '@/services/invoice.service'
import { customerService } from '@/services/customer.service'
import { productService } from '@/services/product.service'
import { bankCardService } from '@/services/bankCard.service'
import type { CheckDetailsValue } from '@/components/common/CheckFields'
import { logger } from '@/utils/logger'
import { toast } from 'sonner'
import type { BankCard, Customer, InvoiceDetail, PaymentMethod, Product, SaleType } from 'src/shared/types'
import {
    buildInvoicePayload,
    calculateTotals,
    emptyPayment,
    parseEditableItems,
    toEditableItems,
    toEditablePayments,
    validateInvoiceEdit,
    type EditableItem,
    type EditablePayment
} from './invoiceDetail.utils'

export function useInvoiceDetail() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const editRequested = searchParams.get('edit') === '1'

    const [detail, setDetail] = useState<InvoiceDetail | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [notFound, setNotFound] = useState(false)
    const [customers, setCustomers] = useState<Customer[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [bankCards, setBankCards] = useState<BankCard[]>([])
    const [editMode, setEditMode] = useState(false)
    const [customerId, setCustomerId] = useState('none')
    const [saleType, setSaleType] = useState<SaleType>('normal')
    const [notes, setNotes] = useState('')
    const [editItems, setEditItems] = useState<EditableItem[]>([])
    const [editPayments, setEditPayments] = useState<EditablePayment[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

    const populateForm = useCallback((data: InvoiceDetail) => {
        setCustomerId(data.invoice.customer_id ? String(data.invoice.customer_id) : 'none')
        setSaleType(data.invoice.sale_type ?? 'normal')
        setNotes(data.invoice.notes ?? '')
        setEditItems(toEditableItems(data))
        setEditPayments(toEditablePayments(data))
    }, [])

    const loadDetail = useCallback(async (invoiceId: number) => {
        setIsLoading(true)
        setNotFound(false)
        try {
            const data = await invoiceService.getDetails(invoiceId)
            if (!data) {
                setNotFound(true)
                setDetail(null)
                return
            }
            setDetail(data)
            if (editRequested && data.invoice.status !== 'voided') {
                populateForm(data)
                setEditMode(true)
            }
        } catch (error) {
            logger.error('Failed to load invoice details', error)
            setNotFound(true)
        } finally {
            setIsLoading(false)
        }
    }, [populateForm, editRequested])

    useEffect(() => {
        if (id) void loadDetail(Number(id))
    }, [id, loadDetail])

    useEffect(() => {
        const loadReferenceData = async () => {
            try {
                const [customerList, productList, cardList] = await Promise.all([
                    customerService.getAll(),
                    productService.getAll(),
                    bankCardService.getAll()
                ])
                setCustomers(customerList)
                setProducts(productList)
                setBankCards(cardList)
            } catch (error) {
                logger.error('Failed to load invoice reference data', error)
            }
        }
        void loadReferenceData()
    }, [])

    const startEdit = () => {
        if (!detail || detail.invoice.status === 'voided') return
        populateForm(detail)
        setEditMode(true)
    }

    const cancelEdit = () => {
        setEditMode(false)
        if (detail) populateForm(detail)
        if (editRequested) navigate(`/invoices/${id}`, { replace: true })
    }

    const addItem = () => {
        if (products.length === 0) {
            toast.error('محصولی برای افزودن وجود ندارد')
            return
        }
        const firstProduct = products[0]
        setEditItems((prev) => [...prev, {
            key: `new-item-${Date.now()}`,
            product_id: firstProduct.id!,
            quantity: '1',
            unit_price: String(firstProduct.sale_price),
            discount: '0'
        }])
    }

    const changeItemProduct = (key: string, productId: string) => {
        const selectedProduct = products.find((product) => product.id === Number(productId))
        setEditItems((prev) => prev.map((item) => item.key === key ? {
            ...item,
            product_id: Number(productId),
            unit_price: selectedProduct ? String(selectedProduct.sale_price) : item.unit_price
        } : item))
    }

    const changeItemField = (key: string, field: 'quantity' | 'unit_price' | 'discount', value: string) => {
        setEditItems((prev) => prev.map((item) => item.key === key ? { ...item, [field]: value } : item))
    }

    const removeItem = (key: string) => setEditItems((prev) => prev.filter((item) => item.key !== key))

    const addPayment = () => setEditPayments((prev) => [...prev, emptyPayment()])

    const changePaymentMethod = (key: string, method: PaymentMethod) => {
        setEditPayments((prev) => prev.map((payment) => payment.key === key ? {
            ...payment,
            method,
            is_credit: method === 'credit' ? 1 : 0,
            bank_card_id: method === 'card' ? payment.bank_card_id : null
        } : payment))
    }

    const changePaymentCheck = (key: string, check: CheckDetailsValue) => {
        setEditPayments((prev) => prev.map((payment) => payment.key === key ? { ...payment, check } : payment))
    }

    const changePaymentField = (key: string, field: 'amount' | 'trace_number' | 'bank_card_id', value: string) => {
        setEditPayments((prev) => prev.map((payment) => {
            if (payment.key !== key) return payment
            if (field === 'bank_card_id') {
                return { ...payment, bank_card_id: value ? Number(value) : null, card_number_masked: null }
            }
            return { ...payment, [field]: value }
        }))
    }

    const removePayment = (key: string) => setEditPayments((prev) => prev.filter((payment) => payment.key !== key))

    const parsedItems = parseEditableItems(editItems)
    const totals = calculateTotals(parsedItems, editPayments)

    const save = async () => {
        if (!detail) return
        if (editItems.length === 0) {
            toast.error('فاکتور باید حداقل یک قلم داشته باشد')
            return
        }
        if (!validateInvoiceEdit(detail, parsedItems, editPayments, totals, customerId)) return
        const payload = buildInvoicePayload(detail, parsedItems, editPayments, { customerId, saleType, notes })
        setIsSaving(true)
        try {
            const updated = await invoiceService.update(payload)
            if (updated) {
                setDetail(updated)
                setEditMode(false)
                if (editRequested) navigate(`/invoices/${id}`, { replace: true })
            }
        } finally {
            setIsSaving(false)
        }
    }

    const remove = async () => {
        if (!detail?.invoice.id) return
        setIsDeleting(true)
        try {
            const deleted = await invoiceService.delete(detail.invoice.id)
            if (deleted) {
                setDeleteDialogOpen(false)
                navigate('/invoices')
            }
        } finally {
            setIsDeleting(false)
        }
    }

    return {
        id, navigate, detail, isLoading, notFound, editMode, customers, products, bankCards,
        customerId, setCustomerId, saleType, setSaleType, notes, setNotes,
        editItems, editPayments, parsedItems, ...totals,
        isSaving, isDeleting, deleteDialogOpen, setDeleteDialogOpen,
        startEdit, cancelEdit, save, remove,
        addItem, changeItemProduct, changeItemField, removeItem,
        addPayment, changePaymentMethod, changePaymentCheck, changePaymentField, removePayment,
        getProductUnit: (productId: number) => products.find((product) => product.id === productId)?.unit
    }
}

export type InvoiceDetailState = ReturnType<typeof useInvoiceDetail>
