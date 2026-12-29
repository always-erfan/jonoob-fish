import { User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Customer } from 'src/shared/types'

interface PaymentCustomerRowProps {
    customer: Customer | null
    onOpenSelect: () => void
}

export function PaymentCustomerRow({ customer, onOpenSelect }: PaymentCustomerRowProps) {
    return (
        <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                    {customer ? customer.name : 'بدون مشتری'}
                </span>
            </div>
            <Button
                variant="outline"
                size="sm"
                onClick={onOpenSelect}
            >
                {customer ? 'تغییر' : 'انتخاب'}
            </Button>
        </div>
    )
}
