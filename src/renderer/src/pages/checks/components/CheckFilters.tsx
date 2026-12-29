import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JalaliDateInput } from '@/components/common/JalaliDateInput'
import { FilterX, Search } from 'lucide-react'
import type { CheckStatus } from 'src/shared/types'

interface CheckFiltersProps {
    searchQuery: string
    onSearchChange: (value: string) => void
    startDate: string
    onStartDateChange: (value: string) => void
    endDate: string
    onEndDateChange: (value: string) => void
    statusFilter: CheckStatus | 'all'
    onStatusChange: (value: CheckStatus | 'all') => void
    hasActiveFilters: boolean
    onClear: () => void
}

export function CheckFilters(props: CheckFiltersProps) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                <div className="relative xl:col-span-2">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="جستجوی شماره چک، بانک، مشتری، تلفن یا فاکتور..." value={props.searchQuery} onChange={(e) => props.onSearchChange(e.target.value)} className="pr-10" />
                </div>
                <JalaliDateInput value={props.startDate} onChange={props.onStartDateChange} ariaLabel="تاریخ ثبت از" placeholder="از تاریخ ثبت" />
                <JalaliDateInput value={props.endDate} onChange={props.onEndDateChange} ariaLabel="تاریخ ثبت تا" placeholder="تا تاریخ ثبت" />
                <Select value={props.statusFilter} onValueChange={(value) => props.onStatusChange(value as CheckStatus | 'all')}>
                    <SelectTrigger><SelectValue placeholder="وضعیت" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                        <SelectItem value="pending">در انتظار وصول</SelectItem>
                        <SelectItem value="cleared">وصول‌شده</SelectItem>
                        <SelectItem value="bounced">برگشتی</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {props.hasActiveFilters && (
                <div className="mt-3 flex justify-end">
                    <Button variant="ghost" size="sm" onClick={props.onClear}><FilterX className="ml-2 h-4 w-4" />پاک کردن فیلترها</Button>
                </div>
            )}
        </div>
    )
}
