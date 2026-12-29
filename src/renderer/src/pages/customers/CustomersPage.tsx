import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { formatPrice } from '@/libs/format'
import { Plus, Search } from 'lucide-react'
import { CustomerForm } from './CustomerForm'
import { SettlementModal } from './SettlementModal'
import { useCustomersPage } from './hooks/useCustomersPage'
import { CustomersTable } from './components/CustomersTable'
import { CustomersPagination } from './components/CustomersPagination'

export function CustomersPage() {
    const c = useCustomersPage()
    const navigate = useNavigate()
    return (
        <div className="space-y-6">
            <PageHeader title="مشتریان" description="مدیریت مشتریان و حساب‌ها"
                actions={<Button onClick={c.add}><Plus className="ml-2 h-4 w-4" />مشتری جدید</Button>} />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-md">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="جستجوی نام، شماره تماس یا آدرس..." value={c.searchQuery} onChange={(e) => c.search(e.target.value)} className="pr-10" />
                </div>
                <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">تعداد در صفحه:</span>
                    <Select value={String(c.pageSize)} onValueChange={c.changePageSize}>
                        <SelectTrigger className="h-9 w-[88px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{[10, 20, 50].map((size) => <SelectItem key={size} value={String(size)}>{formatPrice(size)}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
            </div>
            <div className="data-table-shell">
                <CustomersTable
                    customers={c.customers} isLoading={c.isLoading}
                    onOpen={(id) => navigate(`/customers/${id}`)}
                    onSettle={c.setCustomerToSettle} onEdit={c.edit} onDelete={c.remove}
                />
                <CustomersPagination page={c.page} pageSize={c.pageSize} total={c.total} totalPages={c.totalPages} isLoading={c.isLoading} onPageChange={c.setPage} />
            </div>
            {c.showForm && <CustomerForm customer={c.editingCustomer} onClose={c.closeForm} />}
            <ConfirmDialog
                open={Boolean(c.customerToDelete)}
                onOpenChange={(open) => !open && c.setCustomerToDelete(null)}
                title="آیا مطمئن هستید؟"
                description={`آیا می‌خواهید مشتری "${c.customerToDelete?.name ?? ''}" را حذف کنید؟ این عمل قابل بازگشت نیست.`}
                confirmLabel="حذف"
                onConfirm={c.confirmDelete}
            />
            {c.customerToSettle && (
                <SettlementModal isOpen onClose={() => c.setCustomerToSettle(null)} customerId={c.customerToSettle.id!}
                    customerName={c.customerToSettle.name} onSuccess={() => void c.reload()} />
            )}
        </div>
    )
}
