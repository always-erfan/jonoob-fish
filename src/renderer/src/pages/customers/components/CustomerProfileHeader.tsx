import { Button } from '@/components/ui/button'
import { formatPrice } from '@/libs/format'
import { ArrowRight, DollarSign, User } from 'lucide-react'
import type { Customer } from 'src/shared/types'

interface CustomerProfileHeaderProps {
    customer: Customer
    onBack: () => void
    onSettle: () => void
}

export function CustomerProfileHeader({ customer, onBack, onSettle }: CustomerProfileHeaderProps) {
    return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={onBack}><ArrowRight className="h-5 w-5" /></Button>
                <div>
                    <h1 className="flex items-center gap-2 text-3xl font-bold"><User className="h-8 w-8 text-primary" />{customer.name}</h1>
                    <p className="text-muted-foreground">پروفایل مشتری</p>
                </div>
            </div>
            {customer.credit > 0 && (
                <Button onClick={onSettle} className="bg-green-600 hover:bg-green-700">
                    <DollarSign className="ml-2 h-4 w-4" />پرداخت بدهی ({formatPrice(customer.credit)} تومان)
                </Button>
            )}
        </div>
    )
}
