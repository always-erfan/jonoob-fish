import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { invoiceService } from '@/services/invoice.service'
import { customerService } from '@/services/customer.service'
import { productService } from '@/services/product.service'
import { bankCardService } from '@/services/bankCard.service'
import {
    CheckFields,
    createEmptyCheckDetails,
    validateCheckDetails,
    type CheckDetailsValue,
} from '@/components/common/CheckFields'
import { formatJalali } from '@/libs/jalali'
import { logger } from '@/utils/logger'
import { toast } from 'sonner'
import {
    ArrowRight,
    Banknote,
    Calendar,
    Clock,
    CreditCard,
    Edit,
    FileText,
    Package,
    Phone,
    Plus,
    Save,
    Trash2,
    User,
    X,
} from 'lucide-react'
import type {
    BankCard,
    Customer,
    InvoiceDetail,
    InvoiceStatus,
    PaymentMethod,
    Product,
    SaleType,
    UpdateInvoiceInput,
} from 'src/shared/types'

const formatPrice = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatQuantity = (value: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 3 }).format(value)

const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString('fa-IR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    })

const saleTypeLabels: Record<string, string> = {
    normal: 'عادی',
    miscellaneous: 'متفرقه',
    non_printed: 'بدون پرینت',
}

const statusLabels: Record<string, string> = {
    draft: 'پیش‌نویس',
    completed: 'تکمیل‌شده',
    voided: 'باطل‌شده',
}

const paymentMethodLabels: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت بانکی',
    credit: 'نسیه',
    transfer: 'انتقال وجه',
    mixed: 'ترکیبی',
    check: 'چک',
}

interface EditableItem {
    key: string
    product_id: number
    quantity: string
    unit_price: string
    discount: string
}

interface EditablePayment {
    key: string
    method: PaymentMethod
    amount: string
    bank_card_id: number | null
    trace_number: string
    card_number_masked: string | null
    is_credit: number
    notes: string | null
    check: CheckDetailsValue
    check_status?: 'pending' | 'cleared' | 'bounced' | null
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
    if (status === 'completed') {
        return <Badge variant="default">{statusLabels[status]}</Badge>
    }
    if (status === 'voided') {
        return <Badge variant="destructive">{statusLabels[status]}</Badge>
    }
    return <Badge variant="secondary">{statusLabels[status]}</Badge>
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-4 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium">{value}</span>
        </div>
    )
}

export function InvoiceDetailPage() {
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
    const [customerId, setCustomerId] = useState<string>('none')
    const [saleType, setSaleType] = useState<SaleType>('normal')
    const [notes, setNotes] = useState('')
    const [editItems, setEditItems] = useState<EditableItem[]>([])
    const [editPayments, setEditPayments] = useState<EditablePayment[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

    const populateForm = useCallback((data: InvoiceDetail) => {
        setCustomerId(
            data.invoice.customer_id ? String(data.invoice.customer_id) : 'none'
        )
        setSaleType(data.invoice.sale_type ?? 'normal')
        setNotes(data.invoice.notes ?? '')
        setEditItems(
            data.items.map((item) => ({
                key: `item-${item.id}`,
                product_id: item.product_id,
                quantity: String(item.quantity),
                unit_price: String(item.unit_price),
                discount: String(item.discount ?? 0),
            }))
        )
        setEditPayments(
            data.payments.map((payment) => ({
                key: `payment-${payment.id}`,
                method: payment.method,
                amount: String(payment.amount),
                bank_card_id: payment.bank_card_id ?? null,
                trace_number: payment.trace_number ?? '',
                card_number_masked: payment.card_number_masked ?? null,
                is_credit: payment.is_credit ?? 0,
                notes: payment.notes ?? null,
                check: payment.check
                    ? {
                          check_number: payment.check.check_number,
                          bank_name: payment.check.bank_name ?? '',
                          registered_date: payment.check.registered_date,
                          due_date: payment.check.due_date,
                          notes: payment.check.notes ?? '',
                      }
                    : createEmptyCheckDetails(),
                check_status: payment.check?.status ?? null,
            }))
        )
    }, [])

    const loadDetail = useCallback(
        async (invoiceId: number) => {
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
        },
        [populateForm, editRequested]
    )

    useEffect(() => {
        if (id) {
            loadDetail(Number(id))
        }
    }, [id, loadDetail])

    useEffect(() => {
        const loadReferenceData = async () => {
            try {
                const [customerList, productList, cardList] = await Promise.all([
                    customerService.getAll(),
                    productService.getAll(),
                    bankCardService.getAll(),
                ])
                setCustomers(customerList)
                setProducts(productList)
                setBankCards(cardList)
            } catch (error) {
                logger.error('Failed to load invoice reference data', error)
            }
        }
        loadReferenceData()
    }, [])

    const handleStartEdit = () => {
        if (!detail || detail.invoice.status === 'voided') return
        populateForm(detail)
        setEditMode(true)
    }

    const handleCancelEdit = () => {
        setEditMode(false)
        if (detail) {
            populateForm(detail)
        }
        if (editRequested) {
            navigate(`/invoices/${id}`, { replace: true })
        }
    }

    const handleAddItem = () => {
        if (products.length === 0) {
            toast.error('محصولی برای افزودن وجود ندارد')
            return
        }
        const firstProduct = products[0]
        setEditItems((prev) => [
            ...prev,
            {
                key: `new-item-${Date.now()}`,
                product_id: firstProduct.id!,
                quantity: '1',
                unit_price: String(firstProduct.sale_price),
                discount: '0',
            },
        ])
    }

    const handleItemProductChange = (key: string, productId: string) => {
        const selectedProduct = products.find((product) => product.id === Number(productId))
        setEditItems((prev) =>
            prev.map((item) =>
                item.key === key
                    ? {
                          ...item,
                          product_id: Number(productId),
                          unit_price: selectedProduct
                              ? String(selectedProduct.sale_price)
                              : item.unit_price,
                      }
                    : item
            )
        )
    }

    const handleItemFieldChange = (
        key: string,
        field: 'quantity' | 'unit_price' | 'discount',
        value: string
    ) => {
        setEditItems((prev) =>
            prev.map((item) => (item.key === key ? { ...item, [field]: value } : item))
        )
    }

    const handleRemoveItem = (key: string) => {
        setEditItems((prev) => prev.filter((item) => item.key !== key))
    }

    const handleAddPayment = () => {
        setEditPayments((prev) => [
            ...prev,
            {
                key: `new-payment-${Date.now()}`,
                method: 'cash',
                amount: '',
                bank_card_id: null,
                trace_number: '',
                card_number_masked: null,
                is_credit: 0,
                notes: null,
                check: createEmptyCheckDetails(),
                check_status: null,
            },
        ])
    }

    const handlePaymentMethodChange = (key: string, method: PaymentMethod) => {
        setEditPayments((prev) =>
            prev.map((payment) =>
                payment.key === key
                    ? {
                          ...payment,
                          method,
                          is_credit: method === 'credit' ? 1 : 0,
                          bank_card_id: method === 'card' ? payment.bank_card_id : null,
                      }
                    : payment
            )
        )
    }

    const handlePaymentCheckChange = (key: string, check: CheckDetailsValue) => {
        setEditPayments((prev) =>
            prev.map((payment) => (payment.key === key ? { ...payment, check } : payment))
        )
    }

    const handlePaymentFieldChange = (
        key: string,
        field: 'amount' | 'trace_number' | 'bank_card_id',
        value: string
    ) => {
        setEditPayments((prev) =>
            prev.map((payment) => {
                if (payment.key !== key) return payment
                if (field === 'bank_card_id') {
                    return {
                        ...payment,
                        bank_card_id: value ? Number(value) : null,
                        card_number_masked: null,
                    }
                }
                return { ...payment, [field]: value }
            })
        )
    }

    const handleRemovePayment = (key: string) => {
        setEditPayments((prev) => prev.filter((payment) => payment.key !== key))
    }

    const getProductUnit = (productId: number) =>
        products.find((product) => product.id === productId)?.unit

    const parsedItems = editItems.map((item) => {
        const quantity = Number(item.quantity)
        const unitPrice = Number(item.unit_price)
        const discount = Number(item.discount || 0)
        const baseTotal =
            Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0
        const total =
            Number.isFinite(discount) && discount >= 0 ? Math.max(0, baseTotal - discount) : baseTotal
        return { ...item, quantityNum: quantity, unitPriceNum: unitPrice, discountNum: discount, total }
    })

    const editSubtotal = parsedItems.reduce(
        (sum, item) =>
            sum + (Number.isFinite(item.quantityNum) && Number.isFinite(item.unitPriceNum)
                ? item.quantityNum * item.unitPriceNum
                : 0),
        0
    )
    const editDiscount = parsedItems.reduce(
        (sum, item) => sum + (Number.isFinite(item.discountNum) ? item.discountNum : 0),
        0
    )
    const editTotal = parsedItems.reduce((sum, item) => sum + item.total, 0)
    const editPaid = editPayments.reduce((sum, payment) => {
        const amount = Number(payment.amount)
        return sum + (Number.isFinite(amount) ? amount : 0)
    }, 0)
    const editRemaining = editTotal - editPaid

    const handleSave = async () => {
        if (!detail) return
        if (editItems.length === 0) {
            toast.error('فاکتور باید حداقل یک قلم داشته باشد')
            return
        }

        for (const item of parsedItems) {
            if (!item.product_id) {
                toast.error('محصول همه اقلام را انتخاب کنید')
                return
            }
            if (!Number.isFinite(item.quantityNum) || item.quantityNum <= 0) {
                toast.error('تعداد اقلام باید بیشتر از صفر باشد')
                return
            }
            if (!Number.isFinite(item.unitPriceNum) || item.unitPriceNum < 0) {
                toast.error('قیمت واحد نامعتبر است')
                return
            }
            if (!Number.isFinite(item.discountNum) || item.discountNum < 0) {
                toast.error('تخفیف نامعتبر است')
                return
            }
            if (item.discountNum > item.quantityNum * item.unitPriceNum + 0.001) {
                toast.error('تخفیف هر قلم نمی‌تواند بیشتر از مبلغ آن باشد')
                return
            }
        }

        const isCompleted = detail.invoice.status === 'completed'
        if (isCompleted) {
            for (const payment of editPayments) {
                const amount = Number(payment.amount)
                if (!Number.isFinite(amount) || amount <= 0) {
                    toast.error('مبلغ همه پرداخت‌ها باید بیشتر از صفر باشد')
                    return
                }
            }
            if (Math.abs(editPaid - editTotal) > 0.01) {
                toast.error('جمع پرداخت‌ها باید با مبلغ کل فاکتور برابر باشد')
                return
            }
            const creditAmount = editPayments
                .filter((payment) => payment.method === 'credit' || payment.is_credit === 1)
                .reduce((sum, payment) => sum + Number(payment.amount), 0)
            if (creditAmount > 0 && customerId === 'none') {
                toast.error('برای ثبت نسیه باید مشتری انتخاب شود')
                return
            }
            const checkPayments = editPayments.filter((payment) => payment.method === 'check')
            if (checkPayments.length > 0 && customerId === 'none') {
                toast.error('برای ثبت فروش چکی باید مشتری انتخاب شود')
                return
            }
            for (const payment of checkPayments) {
                const checkError = validateCheckDetails(payment.check)
                if (checkError) {
                    toast.error(checkError)
                    return
                }
            }
        }

        const payload: UpdateInvoiceInput = {
            invoice_id: detail.invoice.id!,
            customer_id: customerId === 'none' ? null : Number(customerId),
            notes: notes.trim() ? notes.trim() : null,
            sale_type: saleType,
            items: parsedItems.map((item) => ({
                id: item.key.startsWith('item-') ? Number(item.key.replace('item-', '')) : undefined,
                product_id: item.product_id,
                quantity: item.quantityNum,
                unit_price: item.unitPriceNum,
                discount: item.discountNum,
            })),
        }

        if (isCompleted) {
            payload.payments = editPayments.map((payment) => ({
                id: payment.key.startsWith('payment-')
                    ? Number(payment.key.replace('payment-', ''))
                    : undefined,
                amount: Number(payment.amount),
                method: payment.method,
                bank_card_id: payment.bank_card_id,
                trace_number: payment.trace_number.trim() || null,
                card_number_masked: payment.card_number_masked,
                is_credit: payment.method === 'credit' ? 1 : 0,
                notes: payment.notes,
                check:
                    payment.method === 'check'
                        ? {
                              check_number: payment.check.check_number.trim(),
                              bank_name: payment.check.bank_name.trim() || null,
                              registered_date: payment.check.registered_date,
                              due_date: payment.check.due_date,
                              notes: payment.check.notes.trim() || null,
                          }
                        : undefined,
            }))
        }

        setIsSaving(true)
        try {
            const updated = await invoiceService.update(payload)
            if (updated) {
                setDetail(updated)
                setEditMode(false)
                if (editRequested) {
                    navigate(`/invoices/${id}`, { replace: true })
                }
            }
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async () => {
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

    if (isLoading) {
        return (
            <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                    در حال بارگذاری فاکتور...
                </CardContent>
            </Card>
        )
    }

    if (notFound || !detail) {
        return (
            <div className="space-y-4">
                <Button variant="outline" onClick={() => navigate('/invoices')}>
                    <ArrowRight className="ml-2 h-4 w-4" />
                    بازگشت به لیست فاکتورها
                </Button>
                <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                        فاکتور مورد نظر یافت نشد
                    </CardContent>
                </Card>
            </div>
        )
    }

    const invoice = detail.invoice
    const canEdit = invoice.status !== 'voided'

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/invoices')}>
                        <ArrowRight className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            فاکتور <span className="font-mono">{invoice.invoice_number}</span>
                            <StatusBadge status={invoice.status} />
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            جزئیات کامل اقلام، پرداخت‌ها و اطلاعات فاکتور
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {editMode ? (
                        <>
                            <Button
                                variant="outline"
                                onClick={handleCancelEdit}
                                disabled={isSaving}
                            >
                                <X className="ml-2 h-4 w-4" />
                                انصراف
                            </Button>
                            <Button onClick={handleSave} disabled={isSaving}>
                                <Save className="ml-2 h-4 w-4" />
                                {isSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                            </Button>
                        </>
                    ) : (
                        <>
                            {canEdit && (
                                <Button onClick={handleStartEdit}>
                                    <Edit className="ml-2 h-4 w-4" />
                                    ویرایش فاکتور
                                </Button>
                            )}
                            <Button
                                variant="destructive"
                                onClick={() => setDeleteDialogOpen(true)}
                                disabled={isDeleting}
                            >
                                <Trash2 className="ml-2 h-4 w-4" />
                                حذف فاکتور
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {editMode ? (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">اطلاعات فاکتور</CardTitle>
                            <CardDescription>
                                مشتری، نوع فروش و توضیحات فاکتور را ویرایش کنید
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="invoice-customer">مشتری</Label>
                                <Select value={customerId} onValueChange={setCustomerId}>
                                    <SelectTrigger id="invoice-customer">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">بدون مشتری</SelectItem>
                                        {customers.map((customer) => (
                                            <SelectItem
                                                key={customer.id}
                                                value={String(customer.id)}
                                            >
                                                {customer.name}
                                                {customer.phone ? ` - ${customer.phone}` : ''}
                                                {customer.active === 0 ? ' (غیرفعال)' : ''}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="invoice-sale-type">نوع فروش</Label>
                                <Select
                                    value={saleType}
                                    onValueChange={(value) => setSaleType(value as SaleType)}
                                >
                                    <SelectTrigger id="invoice-sale-type">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="normal">عادی</SelectItem>
                                        <SelectItem value="miscellaneous">متفرقه</SelectItem>
                                        <SelectItem value="non_printed">بدون پرینت</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 md:col-span-3">
                                <Label htmlFor="invoice-notes">توضیحات</Label>
                                <Textarea
                                    id="invoice-notes"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={2}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <div>
                                <CardTitle className="text-lg">اقلام فاکتور</CardTitle>
                                <CardDescription>
                                    مقدار، قیمت واحد و تخفیف هر قلم را می‌توانید تغییر دهید
                                </CardDescription>
                            </div>
                            <Button variant="outline" size="sm" onClick={handleAddItem}>
                                <Plus className="ml-2 h-4 w-4" />
                                افزودن قلم
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="data-table-shell">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="min-w-[190px]">محصول</TableHead>
                                            <TableHead className="min-w-[110px]">مقدار</TableHead>
                                            <TableHead className="min-w-[130px]">قیمت واحد</TableHead>
                                            <TableHead className="min-w-[120px]">تخفیف</TableHead>
                                            <TableHead>جمع</TableHead>
                                            <TableHead className="w-[60px]">حذف</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {parsedItems.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-6">
                                                    قلمی برای این فاکتور ثبت نشده است
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            parsedItems.map((item) => (
                                                <TableRow key={item.key}>
                                                    <TableCell>
                                                        <Select
                                                            value={String(item.product_id)}
                                                            onValueChange={(value) =>
                                                                handleItemProductChange(item.key, value)
                                                            }
                                                        >
                                                            <SelectTrigger className="h-9">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {products.map((product) => (
                                                                    <SelectItem
                                                                        key={product.id}
                                                                        value={String(product.id)}
                                                                    >
                                                                        {product.name}
                                                                        {product.active === 0
                                                                            ? ' (غیرفعال)'
                                                                            : ''}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-1">
                                                            <Input
                                                                type="number"
                                                                step="any"
                                                                min="0"
                                                                value={item.quantity}
                                                                onChange={(e) =>
                                                                    handleItemFieldChange(
                                                                        item.key,
                                                                        'quantity',
                                                                        e.target.value
                                                                    )
                                                                }
                                                                className="h-9 w-24"
                                                            />
                                                            <span className="text-xs text-muted-foreground">
                                                                {getProductUnit(item.product_id) === 'kg'
                                                                    ? 'کیلو'
                                                                    : getProductUnit(item.product_id) ===
                                                                        'gram'
                                                                      ? 'گرم'
                                                                      : 'عدد'}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            min="0"
                                                            value={item.unit_price}
                                                            onChange={(e) =>
                                                                handleItemFieldChange(
                                                                    item.key,
                                                                    'unit_price',
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="h-9 w-28"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            min="0"
                                                            value={item.discount}
                                                            onChange={(e) =>
                                                                handleItemFieldChange(
                                                                    item.key,
                                                                    'discount',
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="h-9 w-24"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="font-bold">
                                                        {formatPrice(item.total)} تومان
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="text-destructive"
                                                            title="حذف قلم"
                                                            onClick={() => handleRemoveItem(item.key)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="mt-4 flex flex-col items-end gap-1 text-sm">
                                <InfoRow label="جمع جزء:" value={`${formatPrice(editSubtotal)} تومان`} />
                                <InfoRow
                                    label="تخفیف:"
                                    value={`-${formatPrice(editDiscount)} تومان`}
                                />
                                <div className="flex justify-between gap-8 border-t pt-2 text-base font-bold">
                                    <span>مبلغ نهایی:</span>
                                    <span className="text-primary">{formatPrice(editTotal)} تومان</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {invoice.status === 'completed' && (
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0">
                                <div>
                                    <CardTitle className="text-lg">پرداخت‌ها</CardTitle>
                                    <CardDescription>
                                        روش و مبلغ پرداخت‌ها باید با مبلغ نهایی فاکتور برابر باشد
                                    </CardDescription>
                                </div>
                                <Button variant="outline" size="sm" onClick={handleAddPayment}>
                                    <Plus className="ml-2 h-4 w-4" />
                                    افزودن پرداخت
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {editPayments.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        پرداختی ثبت نشده است
                                    </p>
                                ) : (
                                    editPayments.map((payment) => {
                                        const checkLocked = payment.check_status === 'cleared'
                                        return (
                                        <div
                                            key={payment.key}
                                            className="space-y-3 rounded-lg border p-3"
                                        >
                                            <div className="flex flex-wrap items-end gap-3">
                                                <div className="min-w-[130px] flex-1 space-y-1">
                                                    <Label className="text-xs">روش پرداخت</Label>
                                                    <Select
                                                        value={payment.method}
                                                        disabled={checkLocked}
                                                        onValueChange={(value) =>
                                                            handlePaymentMethodChange(
                                                                payment.key,
                                                                value as PaymentMethod
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger className="h-9">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {Object.entries(paymentMethodLabels).map(
                                                                ([value, label]) => (
                                                                    <SelectItem key={value} value={value}>
                                                                        {label}
                                                                    </SelectItem>
                                                                )
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="min-w-[120px] flex-1 space-y-1">
                                                    <Label className="text-xs">مبلغ (تومان)</Label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        disabled={checkLocked}
                                                        value={payment.amount}
                                                        onChange={(e) =>
                                                            handlePaymentFieldChange(
                                                                payment.key,
                                                                'amount',
                                                                e.target.value
                                                            )
                                                        }
                                                        className="h-9"
                                                    />
                                                </div>
                                                {payment.method === 'card' && (
                                                    <div className="min-w-[150px] flex-1 space-y-1">
                                                        <Label className="text-xs">کارت بانکی</Label>
                                                        <Select
                                                            value={
                                                                payment.bank_card_id
                                                                    ? String(payment.bank_card_id)
                                                                    : ''
                                                            }
                                                            onValueChange={(value) =>
                                                                handlePaymentFieldChange(
                                                                    payment.key,
                                                                    'bank_card_id',
                                                                    value
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger className="h-9">
                                                                <SelectValue placeholder="انتخاب کارت" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {bankCards.map((card) => (
                                                                    <SelectItem
                                                                        key={card.id}
                                                                        value={String(card.id)}
                                                                    >
                                                                        {card.bank_name} -{' '}
                                                                        {card.card_number.slice(-4)}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                )}
                                                <div className="min-w-[130px] flex-1 space-y-1">
                                                    <Label className="text-xs">شماره پیگیری</Label>
                                                    <Input
                                                        value={payment.trace_number}
                                                        disabled={checkLocked}
                                                        onChange={(e) =>
                                                            handlePaymentFieldChange(
                                                                payment.key,
                                                                'trace_number',
                                                                e.target.value
                                                            )
                                                        }
                                                        className="h-9"
                                                    />
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive"
                                                    title="حذف پرداخت"
                                                    disabled={checkLocked}
                                                    onClick={() => handleRemovePayment(payment.key)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>

                                            {payment.method === 'check' && (
                                                <div className="space-y-1.5">
                                                    {checkLocked && (
                                                        <p className="text-xs text-amber-700">
                                                            این چک وصول شده است و اطلاعات آن قابل تغییر نیست.
                                                        </p>
                                                    )}
                                                    <CheckFields
                                                        value={payment.check}
                                                        onChange={(value) =>
                                                            handlePaymentCheckChange(payment.key, value)
                                                        }
                                                        disabled={checkLocked}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                        )
                                    })
                                )}
                                <div className="flex flex-col items-end gap-1 border-t pt-3 text-sm">
                                    <InfoRow
                                        label="جمع پرداخت‌ها:"
                                        value={`${formatPrice(editPaid)} تومان`}
                                    />
                                    <InfoRow
                                        label="باقی‌مانده:"
                                        value={`${formatPrice(editRemaining)} تومان`}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            ) : (
                <>
                    <div className="grid gap-4 lg:grid-cols-3">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    اطلاعات مشتری
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <InfoRow
                                    label="نام مشتری:"
                                    value={detail.customer_name || 'بدون مشتری'}
                                />
                                <div className="flex justify-between gap-4 text-sm">
                                    <span className="text-muted-foreground">شماره تماس:</span>
                                    <span className="font-medium flex items-center gap-1">
                                        <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                        {detail.customer_phone || '-'}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    اطلاعات ثبت
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <div className="flex justify-between gap-4 text-sm">
                                    <span className="text-muted-foreground">تاریخ ثبت:</span>
                                    <span className="font-medium">
                                        {invoice.created_at
                                            ? formatDateTime(invoice.created_at)
                                            : '-'}
                                    </span>
                                </div>
                                <InfoRow
                                    label="نوع فروش:"
                                    value={saleTypeLabels[invoice.sale_type ?? 'normal'] ?? '-'}
                                />
                                <div className="flex justify-between gap-4 text-sm">
                                    <span className="text-muted-foreground">کاربر ثبت‌کننده:</span>
                                    <span className="font-medium flex items-center gap-1">
                                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                        {detail.user_name || `#${invoice.user_id}`}
                                    </span>
                                </div>
                                <InfoRow label="شیفت:" value={`#${invoice.shift_id}`} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Banknote className="h-4 w-4" />
                                    خلاصه مالی
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <InfoRow label="جمع جزء:" value={`${formatPrice(invoice.subtotal)} تومان`} />
                                <InfoRow
                                    label="تخفیف:"
                                    value={`-${formatPrice(invoice.discount)} تومان`}
                                />
                                <div className="flex justify-between gap-4 border-t pt-2 text-base font-bold">
                                    <span>مبلغ کل:</span>
                                    <span className="text-primary">
                                        {formatPrice(invoice.total)} تومان
                                    </span>
                                </div>
                                {invoice.remaining_credit > 0 && (
                                    <InfoRow
                                        label="نسیه باقی‌مانده:"
                                        value={`${formatPrice(invoice.remaining_credit)} تومان`}
                                    />
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {invoice.notes && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base">توضیحات</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm">{invoice.notes}</p>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Package className="h-5 w-5" />
                                اقلام فاکتور
                            </CardTitle>
                            <CardDescription>
                                {formatPrice(detail.items.length)} قلم در این فاکتور ثبت شده است
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="data-table-shell">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>محصول</TableHead>
                                            <TableHead>مقدار</TableHead>
                                            <TableHead>قیمت واحد</TableHead>
                                            <TableHead>تخفیف</TableHead>
                                            <TableHead>جمع</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {detail.items.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-8">
                                                    قلمی برای این فاکتور ثبت نشده است
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            detail.items.map((item) => (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-medium">
                                                        {item.product_name}
                                                    </TableCell>
                                                    <TableCell>
                                                        {formatQuantity(item.quantity)}
                                                    </TableCell>
                                                    <TableCell>
                                                        {formatPrice(item.unit_price)} تومان
                                                    </TableCell>
                                                    <TableCell
                                                        className={
                                                            item.discount > 0
                                                                ? 'text-destructive'
                                                                : 'text-muted-foreground'
                                                        }
                                                    >
                                                        {item.discount > 0
                                                            ? `-${formatPrice(item.discount)}`
                                                            : '-'}
                                                    </TableCell>
                                                    <TableCell className="font-bold">
                                                        {formatPrice(item.total)} تومان
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <CreditCard className="h-5 w-5" />
                                پرداخت‌ها
                            </CardTitle>
                            <CardDescription>
                                روش‌های پرداخت ثبت‌شده برای این فاکتور
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="data-table-shell">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>روش پرداخت</TableHead>
                                            <TableHead>مبلغ</TableHead>
                                            <TableHead>کارت بانکی</TableHead>
                                            <TableHead>جزئیات چک</TableHead>
                                            <TableHead>شماره پیگیری</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {detail.payments.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-8">
                                                    پرداختی برای این فاکتور ثبت نشده است
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            detail.payments.map((payment) => (
                                                <TableRow key={payment.id}>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            {payment.method === 'card' ? (
                                                                <CreditCard className="h-4 w-4" />
                                                            ) : payment.method === 'check' ? (
                                                                <FileText className="h-4 w-4" />
                                                            ) : (
                                                                <Banknote className="h-4 w-4" />
                                                            )}
                                                            {paymentMethodLabels[payment.method] ??
                                                                payment.method}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-bold">
                                                        {formatPrice(payment.amount)} تومان
                                                    </TableCell>
                                                    <TableCell>
                                                        {payment.bank_card_name ||
                                                            payment.card_number_masked ||
                                                            '-'}
                                                    </TableCell>
                                                    <TableCell className="text-xs">
                                                        {payment.check ? (
                                                            <div className="space-y-0.5">
                                                                <div className="font-mono">
                                                                    {payment.check.check_number}
                                                                    {payment.check.bank_name
                                                                        ? ` • ${payment.check.bank_name}`
                                                                        : ''}
                                                                </div>
                                                                <div className="text-muted-foreground">
                                                                    ثبت:{' '}
                                                                    {formatJalali(payment.check.registered_date)}{' '}
                                                                    • سررسید:{' '}
                                                                    {formatJalali(payment.check.due_date)}
                                                                </div>
                                                                <div>
                                                                    {payment.check.status === 'cleared'
                                                                        ? 'وصول‌شده'
                                                                        : payment.check.status === 'bounced'
                                                                          ? 'برگشتی'
                                                                          : 'در انتظار وصول'}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs">
                                                        {payment.trace_number || '-'}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>حذف فاکتور {invoice.invoice_number}؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            فاکتور به‌طور کامل حذف می‌شود و قابل بازگشت نیست. موجودی کالا،
                            پرداخت‌ها، چک‌های در انتظار وصول، نسیه مشتری و انعام‌های مرتبط نیز
                            به‌صورت خودکار اصلاح می‌شوند.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>انصراف</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={isDeleting}
                            onClick={(event) => {
                                event.preventDefault()
                                void handleDelete()
                            }}
                        >
                            {isDeleting ? 'در حال حذف...' : 'حذف فاکتور'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
