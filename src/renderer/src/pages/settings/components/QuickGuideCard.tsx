import { Info } from 'lucide-react'

export function QuickGuideCard() {
    return (
        <section className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold">
                <Info className="h-4 w-4 text-primary" />
                راهنمای سریع
            </div>
            <ul className="mt-3 space-y-2.5 text-[10px] leading-5 text-muted-foreground">
                <li>
                    مقدار <span className="font-mono text-foreground">AUTO</span> پورت USB ترازو
                    را به‌صورت خودکار شناسایی می‌کند.
                </li>
                <li>
                    مقدار پیش‌فرض نرخ انتقال{' '}
                    <span className="font-mono text-foreground">9600</span> است.
                </li>
                <li>
                    پس از ذخیره تنظیمات، اتصال ترازو را دوباره برقرار کنید تا مقادیر جدید اعمال
                    شوند.
                </li>
            </ul>
        </section>
    )
}
