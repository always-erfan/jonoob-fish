import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { JalaliDateInput } from './JalaliDateInput'
import { todayISO } from '@/libs/jalali'

export interface CheckDetailsValue {
    check_number: string
    bank_name: string
    registered_date: string
    due_date: string
    notes: string
}

export const createEmptyCheckDetails = (): CheckDetailsValue => ({
    check_number: '',
    bank_name: '',
    registered_date: todayISO(),
    due_date: '',
    notes: ''
})

export const validateCheckDetails = (value: CheckDetailsValue): string | null => {
    if (!value.check_number.trim()) return 'شماره چک الزامی است'
    if (!value.registered_date) return 'تاریخ ثبت چک معتبر نیست'
    if (!value.due_date) return 'تاریخ سررسید چک معتبر نیست'
    if (value.due_date < value.registered_date) {
        return 'تاریخ سررسید نمی‌تواند قبل از تاریخ ثبت باشد'
    }
    return null
}

interface CheckFieldsProps {
    value: CheckDetailsValue
    onChange: (value: CheckDetailsValue) => void
    showNotes?: boolean
    compact?: boolean
    disabled?: boolean
}

export function CheckFields({
    value,
    onChange,
    showNotes = true,
    compact = false,
    disabled = false
}: CheckFieldsProps) {
    const update = (field: keyof CheckDetailsValue, fieldValue: string) => {
        onChange({ ...value, [field]: fieldValue })
    }

    return (
        <div
            className={
                compact
                    ? 'grid w-full gap-3 rounded-lg border bg-muted/30 p-3 pt-2 sm:grid-cols-2 lg:grid-cols-4'
                    : 'grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2'
            }
        >
            <div className="space-y-1.5">
                <Label className="text-xs">شماره چک *</Label>
                <Input
                    value={value.check_number}
                    onChange={(e) => update('check_number', e.target.value)}
                    placeholder="مثلاً ۱۲۳۴۵۶"
                    dir="ltr"
                    disabled={disabled}
                    className="h-9 text-left"
                />
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">بانک</Label>
                <Input
                    value={value.bank_name}
                    onChange={(e) => update('bank_name', e.target.value)}
                    placeholder="نام بانک"
                    disabled={disabled}
                    className="h-9"
                />
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">تاریخ ثبت (شمسی) *</Label>
                <JalaliDateInput
                    value={value.registered_date}
                    onChange={(iso) => update('registered_date', iso)}
                    disabled={disabled}
                    className="h-9"
                />
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">تاریخ سررسید (شمسی) *</Label>
                <JalaliDateInput
                    value={value.due_date}
                    onChange={(iso) => update('due_date', iso)}
                    disabled={disabled}
                    className="h-9"
                />
            </div>
            {showNotes && (
                <div className={compact ? 'space-y-1.5 sm:col-span-2 lg:col-span-4' : 'space-y-1.5 sm:col-span-2'}>
                    <Label className="text-xs">توضیحات چک</Label>
                    <Input
                        value={value.notes}
                        onChange={(e) => update('notes', e.target.value)}
                        placeholder="توضیحات اختیاری"
                        disabled={disabled}
                        className="h-9"
                    />
                </div>
            )}
        </div>
    )
}
