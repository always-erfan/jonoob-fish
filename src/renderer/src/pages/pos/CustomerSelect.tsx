import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { customerService } from '@/services/customer.service'
import type { Customer } from 'src/shared/types'
import { Search, User, X } from 'lucide-react'

interface CustomerSelectProps {
    isOpen: boolean
    onClose: () => void
    onSelect: (customer: Customer | null) => void
}

export function CustomerSelect({ isOpen, onClose, onSelect }: CustomerSelectProps) {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

    useEffect(() => {
        loadCustomers()
    }, [])

    const loadCustomers = async () => {
        const data = await customerService.getAll()
        // FIX: Only show active customers
        const activeCustomers = data.filter(c => c.active === 1)
        setCustomers(activeCustomers)
    }

    const filteredCustomers = customers.filter(
        (customer) =>
            customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            customer.phone?.includes(searchQuery)
    )

    const handleSelect = () => {
        onSelect(selectedCustomer)
        onClose()
    }

    const handleClearSelection = () => {
        setSelectedCustomer(null)
        onSelect(null)
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>انتخاب مشتری</DialogTitle>
                    <DialogDescription>
                        مشتری مورد نظر را جستجو و انتخاب کنید
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="جستجوی نام یا شماره تماس..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pr-10"
                            autoFocus
                        />
                    </div>

                    {/* Customer List */}
                    <ScrollArea className="h-[300px] rounded-md border">
                        <div className="p-2 space-y-1">
                            {filteredCustomers.map((customer) => (
                                <Button
                                    key={customer.id}
                                    variant={selectedCustomer?.id === customer.id ? 'default' : 'ghost'}
                                    className="w-full justify-start gap-2"
                                    onClick={() => setSelectedCustomer(customer)}
                                >
                                    <User className="h-4 w-4" />
                                    <div className="flex flex-col items-start">
                                        <span className="text-sm font-medium">{customer.name}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {customer.phone || 'بدون شماره تماس'}
                                        </span>
                                    </div>
                                    {customer.credit > 0 && (
                                        <span className="mr-auto text-xs text-destructive">
                                            بدهی: {customer.credit.toLocaleString('fa-IR')}
                                        </span>
                                    )}
                                </Button>
                            ))}
                            {filteredCustomers.length === 0 && (
                                <div className="text-center text-muted-foreground py-8 text-sm">
                                    مشتری‌ای یافت نشد
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={handleClearSelection}>
                        <X className="ml-2 h-4 w-4" />
                        بدون مشتری
                    </Button>
                    <Button onClick={handleSelect} disabled={!selectedCustomer}>
                        انتخاب مشتری
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}