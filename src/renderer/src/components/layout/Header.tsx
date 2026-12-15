import { Bell, User, CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
export function Header() {
    const today = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
    return <header className="print:hidden flex h-[68px] shrink-0 items-center justify-between border-b border-border bg-white/90 px-5 md:px-7">
        <div><h2 className="text-sm font-bold md:text-base">خوش آمدید</h2><p className="mt-0.5 text-[11px] text-muted-foreground">به پنل مدیریت ماهی جنوب خوش آمدید</p></div>
        <div className="flex items-center gap-3"><div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><CalendarDays className="h-4 w-4"/>{today}</div><Button variant="ghost" size="icon" aria-label="اعلان‌ها"><Bell className="h-[18px] w-[18px]"/></Button><div className="flex items-center gap-2 border-r border-border pr-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-muted-foreground"><User className="h-[18px] w-[18px]"/></div><div className="hidden sm:block"><p className="text-xs font-semibold">مدیر</p><p className="text-[10px] text-muted-foreground">مدیر سیستم</p></div></div></div>
    </header>
}
