import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, User, UserPlus } from 'lucide-react'
import type { Customer } from 'src/shared/types'

interface CustomerListViewProps {
    customers: Customer[]
    searchQuery: string
    onSearchChange: (value: string) => void
    selectedCustomer: Customer | null
    onSelect: (customer: Customer) => void
    onCreate: () => void
}

export function CustomerListView({ customers, searchQuery, onSearchChange, selectedCustomer, onSelect, onCreate }: CustomerListViewProps) {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="جستجوی نام یا شماره تماس..." value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} className="pr-10" autoFocus />
                </div>
                <Button type="button" onClick={onCreate} className="shrink-0 gap-1.5" title="ساخت سریع مشتری جدید">
                    <UserPlus className="h-4 w-4" />مشتری جدید
                </Button>
            </div>
            <ScrollArea className="h-[300px] rounded-md border">
                <div className="space-y-1 p-2">
                    {customers.map((customer) => (
                        <Button key={customer.id} variant={selectedCustomer?.id === customer.id ? 'default' : 'ghost'} className="w-full justify-start gap-2" onClick={() => onSelect(customer)}>
                            <User className="h-4 w-4" />
                            <div className="flex flex-col items-start">
                                <span className="text-sm font-medium">{customer.name}</span>
                                <span className="text-xs text-muted-foreground">{customer.phone || 'بدون شماره تماس'}</span>
                            </div>
                            {customer.credit > 0 && <span className="mr-auto text-xs text-destructive">بدهی: {customer.credit.toLocaleString('fa-IR')}</span>}
                        </Button>
                    ))}
                    {customers.length === 0 && (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            مشتری‌ای یافت نشد
                            <div className="mt-2">
                                <Button type="button" variant="link" size="sm" className="gap-1.5" onClick={onCreate}>
                                    <UserPlus className="h-4 w-4" />ساخت مشتری جدید
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    )
}
