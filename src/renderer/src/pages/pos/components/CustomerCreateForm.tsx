import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DialogFooter } from '@/components/ui/dialog'
import { ArrowRight, Loader2 } from 'lucide-react'

interface CustomerCreateFormProps {
    name: string
    onNameChange: (value: string) => void
    phone: string
    onPhoneChange: (value: string) => void
    error: string
    onErrorClear: () => void
    isCreating: boolean
    onSubmit: (event: FormEvent) => void
    onBack: () => void
}

export function CustomerCreateForm(props: CustomerCreateFormProps) {
    return (
        <form onSubmit={props.onSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="quick-customer-name">نام مشتری</Label>
                <Input id="quick-customer-name" value={props.name} onChange={(e) => { props.onNameChange(e.target.value); if (props.error) props.onErrorClear() }} autoFocus disabled={props.isCreating} />
                {props.error && <p className="text-sm text-destructive">{props.error}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="quick-customer-phone">شماره تماس (اختیاری)</Label>
                <Input id="quick-customer-phone" type="tel" value={props.phone} onChange={(e) => props.onPhoneChange(e.target.value)} disabled={props.isCreating} />
            </div>
            <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={props.onBack} disabled={props.isCreating}>
                    <ArrowRight className="ml-2 h-4 w-4" />بازگشت به لیست
                </Button>
                <Button type="submit" disabled={props.isCreating}>
                    {props.isCreating && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                    {props.isCreating ? 'در حال ثبت...' : 'ثبت و انتخاب مشتری'}
                </Button>
            </DialogFooter>
        </form>
    )
}
