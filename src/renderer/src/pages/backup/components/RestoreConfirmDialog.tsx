import { ConfirmDialog } from '@/components/common/ConfirmDialog'

interface RestoreConfirmDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: () => void | Promise<void>
}

export function RestoreConfirmDialog({
    open,
    onOpenChange,
    onConfirm,
}: RestoreConfirmDialogProps) {
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            title="آیا مطمئن هستید؟"
            description="با بازیابی این پشتیبان، تمام داده‌های فعلی با داده‌های پشتیبان جایگزین می‌شوند. قبل از ادامه، یک پشتیبان از وضعیت فعلی ایجاد می‌شود."
            confirmLabel="بازیابی"
            cancelLabel="انصراف"
            destructive={false}
            onConfirm={onConfirm}
        />
    )
}
