import { useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { CustomerForm } from './CustomerForm'
import { customerService } from '@/services/customer.service'
import { toast } from 'sonner'
import { Plus, Edit, Trash2, Search, DollarSign, User, Eye } from 'lucide-react'
import type { Customer } from 'src/shared/types'
import { useNavigate } from 'react-router-dom'
import { logger } from '@/utils/logger'

export function CustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [searchQuery, setSearchQuery] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
    const [settleDialogOpen, setSettleDialogOpen] = useState(false)
    const [customerToSettle, setCustomerToSettle] = useState<Customer | null>(null)
    const navigate = useNavigate()

    const loadCustomers = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await customerService.list({
                page,
                pageSize,
                search: searchQuery,
            })
            if (result) {
                setCustomers(result.items)
                setTotal(result.total)
                if (page > result.totalPages) {
                    setPage(result.totalPages)
                }
            } else {
                setCustomers([])
                setTotal(0)
            }
        } catch (error) {
            logger.error('Failed to load customers', error)
            setCustomers([])
            setTotal(0)
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchQuery])

    useEffect(() => {
        loadCustomers()
    }, [loadCustomers])

    const handleSearchChange = (value: string) => {
        setSearchQuery(value)
        setPage(1)
    }

    const handlePageSizeChange = (value: string) => {
        setPageSize(Number(value))
        setPage(1)
    }

    const handleAdd = () => {
        setEditingCustomer(null)
        setShowForm(true)
    }

    const handleEdit = (customer: Customer) => {
        setEditingCustomer(customer)
        setShowForm(true)
    }

    const handleDelete = (customer: Customer) => {
        setCustomerToDelete(customer)
        setDeleteDialogOpen(true)
    }

    const handleSettle = (customer: Customer) => {
        setCustomerToSettle(customer)
        setSettleDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (customerToDelete) {
            await customerService.delete(customerToDelete.id!)
            await loadCustomers()
            setDeleteDialogOpen(false)
            setCustomerToDelete(null)
        }
    }

    const confirmSettle = async () => {
        if (customerToSettle && customerToSettle.credit > 0) {
            const success = await customerService.updateCredit(
                customerToSettle.id!,
                -customerToSettle.credit
            )
            if (success) {
                toast.success(`بدهی ${customerToSettle.name} تسویه شد`)
                await loadCustomers()
            }
            setSettleDialogOpen(false)
            setCustomerToSettle(null)
        }
    }

    const handleFormClose = () => {
        setShowForm(false)
        setEditingCustomer(null)
        loadCustomers()
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1
    const toItem = Math.min(page * pageSize, total)

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">مشتریان</h1>
                    <p className="text-muted-foreground">مدیریت مشتریان و حساب‌ها</p>
                </div>
                <Button onClick={handleAdd}>
                    <Plus className="ml-2 h-4 w-4" />
                    مشتری جدید
                </Button>
            </div>

            {/* Search & page size */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-md">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="جستجوی نام، شماره تماس یا آدرس..."
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="pr-10"
                    />
                </div>
                <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">تعداد در صفحه:</span>
                    <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                        <SelectTrigger className="h-9 w-[88px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[10, 20, 50].map((size) => (
                                <SelectItem key={size} value={String(size)}>
                                    {formatPrice(size)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Customers Table */}
            <div className="data-table-shell">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>نام</TableHead>
                            <TableHead>شماره تماس</TableHead>
                            <TableHead>آدرس</TableHead>
                            <TableHead>مانده بدهی</TableHead>
                            <TableHead>وضعیت</TableHead>
                            <TableHead className="w-[150px]">عملیات</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    در حال بارگذاری...
                                </TableCell>
                            </TableRow>
                        ) : customers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    مشتری‌ای یافت نشد
                                </TableCell>
                            </TableRow>
                        ) : (
                            customers.map((customer) => (
                                <TableRow key={customer.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-2">
                                            <User className="h-4 w-4 text-muted-foreground" />
                                            {customer.name}
                                        </div>
                                    </TableCell>
                                    <TableCell>{customer.phone || '-'}</TableCell>
                                    <TableCell className="max-w-xs truncate">
                                        {customer.address || '-'}
                                    </TableCell>
                                    <TableCell>
                                        {customer.credit > 0 ? (
                                            <Badge variant="destructive">
                                                {formatPrice(customer.credit)} تومان
                                            </Badge>
                                        ) : (
                                            <Badge variant="secondary">بدون بدهی</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {customer.active === 1 ? (
                                            <span className="text-green-600">فعال</span>
                                        ) : (
                                            <span className="text-destructive">غیرفعال</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => navigate(`/customers/${customer.id}`)}
                                                title="مشاهده پروفایل"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            {customer.credit > 0 && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleSettle(customer)}
                                                    title="تسویه بدهی"
                                                >
                                                    <DollarSign className="h-4 w-4 text-green-600" />
                                                </Button>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleEdit(customer)}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(customer)}
                                                className="text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                    <div className="text-sm text-muted-foreground">
                        نمایش {formatPrice(fromItem)} تا {formatPrice(toItem)} از{' '}
                        {formatPrice(total)} مشتری
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(1)}
                            disabled={page <= 1 || isLoading}
                        >
                            اول
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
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
                            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                            disabled={page >= totalPages || isLoading}
                        >
                            بعدی
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(totalPages)}
                            disabled={page >= totalPages || isLoading}
                        >
                            آخر
                        </Button>
                    </div>
                </div>
            </div>

            {showForm && (
                <CustomerForm
                    customer={editingCustomer}
                    onClose={handleFormClose}
                />
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            آیا می‌خواهید مشتری &quot;{customerToDelete?.name}&quot; را حذف کنید؟
                            این عمل قابل بازگشت نیست.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>حذف</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Dialog open={settleDialogOpen} onOpenChange={setSettleDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>تسویه بدهی</DialogTitle>
                        <DialogDescription>
                            آیا می‌خواهید بدهی {customerToSettle?.name} به مبلغ{' '}
                            {formatPrice(customerToSettle?.credit || 0)} تومان را تسویه کنید؟
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSettleDialogOpen(false)}>
                            انصراف
                        </Button>
                        <Button onClick={confirmSettle}>تسویه بدهی</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
