import { Button } from '@/components/ui/button'
import { RotateCcw } from 'lucide-react'

interface DefaultValuesCardProps {
    onReset: () => void
}

export function DefaultValuesCard({ onReset }: DefaultValuesCardProps) {
    return (
        <section className="rounded-2xl border border-dashed border-border bg-secondary/30 p-4">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <p className="text-[11px] font-medium">مقادیر پیش‌فرض</p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
                        AUTO · 9600 · Real
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onReset}
                    className="h-8 rounded-lg px-2.5 text-[10px]"
                >
                    <RotateCcw className="h-3 w-3" />
                    بازنشانی
                </Button>
            </div>
            <p className="mt-3 text-[10px] leading-5 text-muted-foreground">
                برای اعمال مقادیر پیش‌فرض، پس از بازنشانی دکمه ذخیره تنظیمات را بزنید.
            </p>
        </section>
    )
}
