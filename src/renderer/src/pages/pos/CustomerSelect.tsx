import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { ArrowRight, Loader2, Search, User, UserPlus, X } from 'lucide-react'

interface CustomerSelectProps {
    isOpen: boolean
    onClose: () => void
    onSelect: (customer: Customer | null) => void
}

export function CustomerSelect({ isOpen, onClose, onSelect }: CustomerSelectProps) {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
    const [mode, setMode] = useState<'list' | 'create'>('list')
    const [newName, setNewName] = useState('')
    const [newPhone, setNewPhone] = useState('')
    const [nameError, setNameError] = useState('')
    const [isCreating, setIsCreating] = useState(false)

    useEffect(() => {
        if (!isOpen) return
        loadCustomers()
        setMode('list')
        setSearchQuery('')
        setSelectedCustomer(null)
        setNewName('')
        setNewPhone('')
        setNameError('')
        setIsCreating(false)
    }, [isOpen])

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

    const openCreateMode = () => {
        setNameError('')
        setNewName(searchQuery.trim())
        setNewPhone('')
        setMode('create')
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        const name = newName.trim()
        const phone = newPhone.trim()
        if (!name) {
            setNameError('نام مشتری الزامی است')
            return
        }

        setIsCreating(true)
        try {
            const success = await customerService.create({
                name,
                phone: phone || null,
                address: null,
                notes: null,
                credit: 0,
                active: 1,
            })
            if (!success) return

            const data = await customerService.getAll()
            const activeCustomers = data.filter(c => c.active === 1)
            setCustomers(activeCustomers)
            const created = activeCustomers
                .filter(c => c.name === name && (c.phone || '') === phone)
                .sort((a, b) => (b.id || 0) - (a.id || 0))[0]

            if (created) {
                onSelect(created)
                onClose()
            } else {
                setMode('list')
            }
        } finally {
            setIsCreating(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {mode === 'create' ? 'مشتری جدید' : 'انتخاب مشتری'}
                    </DialogTitle>
                    <DialogDescription>
                        {mode === 'create'
                            ? 'اطلاعات مشتری را وارد کنید و سریع ثبت کنید'
                            : 'مشتری مورد نظر را جستجو و انتخاب کنید'}
                    </DialogDescription>
                </DialogHeader>

                {mode === 'list' ? (
                    <div className="space-y-4">
                        {/* Search + Quick Add */}
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="جستجوی نام یا شماره تماس..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pr-10"
                                    autoFocus
                                />
                            </div>
                            <Button
                                type="button"
                                onClick={openCreateMode}
                                className="shrink-0 gap-1.5"
                                title="ساخت سریع مشتری جدید"
                            >
                                <UserPlus className="h-4 w-4" />
                                مشتری جدید
                            </Button>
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
                                        <div className="mt-2">
                                            <Button
                                                type="button"
                                                variant="link"
                                                size="sm"
                                                className="gap-1.5"
                                                onClick={openCreateMode}
                                            >
                                                <UserPlus className="h-4 w-4" />
                                                ساخت مشتری جدید
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    </div>
                ) : (
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="quick-customer-name">نام مشتری</Label>
                            <Input
                                id="quick-customer-name"
                                value={newName}
                                onChange={(e) => {
                                    setNewName(e.target.value)
                                    if (nameError) setNameError('')
                                }}
                                autoFocus
                                disabled={isCreating}
                            />
                            {nameError && (
                                <p className="text-sm text-destructive">{nameError}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="quick-customer-phone">شماره تماس (اختیاری)</Label>
                            <Input
                                id="quick-customer-phone"
                                type="tel"
                                value={newPhone}
                                onChange={(e) => setNewPhone(e.target.value)}
                                disabled={isCreating}
                            />
                        </div>

                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setMode('list')}
                                disabled={isCreating}
                            >
                                <ArrowRight className="ml-2 h-4 w-4" />
                                بازگشت به لیست
                            </Button>
                            <Button type="submit" disabled={isCreating}>
                                {isCreating && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                                {isCreating ? 'در حال ثبت...' : 'ثبت و انتخاب مشتری'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}

                {mode === 'list' && (
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={handleClearSelection}>
                            <X className="ml-2 h-4 w-4" />
                            بدون مشتری
                        </Button>
                        <Button onClick={handleSelect} disabled={!selectedCustomer}>
                            انتخاب مشتری
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}
