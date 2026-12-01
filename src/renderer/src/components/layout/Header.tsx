import { Bell, User } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Header() {
    return (
        <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6 print:hidden">
            <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold">خوش آمدید</h2>
            </div>
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon">
                    <Bell className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-2">
                    <User className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-medium">مدیر</span>
                </div>
            </div>
        </header>
    )
}