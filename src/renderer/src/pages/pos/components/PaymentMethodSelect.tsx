import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Banknote, CreditCard, FileText, Landmark, User } from 'lucide-react'
import type { PaymentMethod } from 'src/shared/types'

const METHOD_OPTIONS = [
    { value: 'cash', label: 'نقدی', icon: Banknote },
    { value: 'card', label: 'کارت بانکی', icon: CreditCard },
    { value: 'check', label: 'چک', icon: FileText },
    { value: 'credit', label: 'نسیه', icon: User },
    { value: 'transfer', label: 'انتقال وجه', icon: Landmark },
] as const

interface PaymentMethodSelectProps {
    value: PaymentMethod
    onChange: (method: PaymentMethod) => void
}

export function PaymentMethodSelect({ value, onChange }: PaymentMethodSelectProps) {
    return (
        <Select value={value} onValueChange={(selected) => onChange(selected as PaymentMethod)}>
            <SelectTrigger className="h-9">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {METHOD_OPTIONS.map(({ value: method, label, icon: Icon }) => (
                    <SelectItem key={method} value={method}>
                        <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {label}
                        </div>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}
