import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FilterX, Search } from 'lucide-react'
import type { InvoiceStatus, SaleType } from 'src/shared/types'
import type { InvoicesListState } from '../useInvoicesList'

export function InvoiceFilters({ state }: { state: InvoicesListState }) {
    const { updateFilter, clearFilters, hasActiveFilters } = state
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
                <div className="relative xl:col-span-2">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="جستجوی شماره فاکتور، مشتری، تلفن یا کالا..."
                        value={state.searchQuery}
                        onChange={(e) => updateFilter(state.setSearchQuery, e.target.value)}
                        className="pr-10"
                    />
                </div>
                <Input
                    type="date"
                    aria-label="از تاریخ"
                    value={state.startDate}
                    onChange={(e) => updateFilter(state.setStartDate, e.target.value)}
                    dir="ltr"
                />
                <Input
                    type="date"
                    aria-label="تا تاریخ"
                    value={state.endDate}
                    onChange={(e) => updateFilter(state.setEndDate, e.target.value)}
                    dir="ltr"
                />
                <Select
                    value={state.statusFilter}
                    onValueChange={(value) => {
                        state.setStatusFilter(value as InvoiceStatus | 'all')
                        state.setPage(1)
                    }}
                >
                    <SelectTrigger><SelectValue placeholder="وضعیت" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                        <SelectItem value="completed">تکمیل‌شده</SelectItem>
                        <SelectItem value="draft">پیش‌نویس</SelectItem>
                        <SelectItem value="voided">باطل‌شده</SelectItem>
                    </SelectContent>
                </Select>
                <Select
                    value={state.saleTypeFilter}
                    onValueChange={(value) => {
                        state.setSaleTypeFilter(value as SaleType | 'all')
                        state.setPage(1)
                    }}
                >
                    <SelectTrigger><SelectValue placeholder="نوع فروش" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">همه انواع فروش</SelectItem>
                        <SelectItem value="normal">عادی</SelectItem>
                        <SelectItem value="miscellaneous">متفرقه</SelectItem>
                        <SelectItem value="non_printed">بدون پرینت</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {hasActiveFilters && (
                <div className="mt-3 flex justify-end">
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                        <FilterX className="ml-2 h-4 w-4" />پاک کردن فیلترها
                    </Button>
                </div>
            )}
        </div>
    )
}
