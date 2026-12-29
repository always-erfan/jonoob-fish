import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { X } from 'lucide-react'
import type { Customer } from 'src/shared/types'
import { useCustomerSelect } from './hooks/useCustomerSelect'
import { CustomerListView } from './components/CustomerListView'
import { CustomerCreateForm } from './components/CustomerCreateForm'

interface CustomerSelectProps {
    isOpen: boolean
    onClose: () => void
    onSelect: (customer: Customer | null) => void
}

export function CustomerSelect({ isOpen, onClose, onSelect }: CustomerSelectProps) {
    const c = useCustomerSelect(isOpen, onClose, onSelect)
    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{c.mode === 'create' ? 'مشتری جدید' : 'انتخاب مشتری'}</DialogTitle>
                    <DialogDescription>
                        {c.mode === 'create' ? 'اطلاعات مشتری را وارد کنید و سریع ثبت کنید' : 'مشتری مورد نظر را جستجو و انتخاب کنید'}
                    </DialogDescription>
                </DialogHeader>
                {c.mode === 'list' ? (
                    <>
                        <CustomerListView
                            customers={c.filteredCustomers}
                            searchQuery={c.searchQuery}
                            onSearchChange={c.setSearchQuery}
                            selectedCustomer={c.selectedCustomer}
                            onSelect={c.setSelectedCustomer}
                            onCreate={c.openCreateMode}
                        />
                        <DialogFooter className="gap-2">
                            <Button variant="outline" onClick={c.handleClearSelection}><X className="ml-2 h-4 w-4" />بدون مشتری</Button>
                            <Button onClick={c.handleSelect} disabled={!c.selectedCustomer}>انتخاب مشتری</Button>
                        </DialogFooter>
                    </>
                ) : (
                    <CustomerCreateForm
                        name={c.newName}
                        onNameChange={c.setNewName}
                        phone={c.newPhone}
                        onPhoneChange={c.setNewPhone}
                        error={c.nameError}
                        onErrorClear={() => c.setNameError('')}
                        isCreating={c.isCreating}
                        onSubmit={c.handleCreate}
                        onBack={() => c.setMode('list')}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
