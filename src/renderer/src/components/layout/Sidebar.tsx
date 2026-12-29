import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/libs/utils'
import { LayoutDashboard, ShoppingCart, Package, FolderTree, Users, CreditCard, Clock, Receipt, Database, FileText, Settings, FileCheck2, HandCoins } from 'lucide-react'
import logo from '@/assets/images/jonoob-fish.png'

const menuItems = [
    { path: '/', label: 'داشبورد', icon: LayoutDashboard },
    { path: '/pos', label: 'صندوق فروش', icon: ShoppingCart },
    { path: '/invoices', label: 'فاکتورها', icon: Receipt },
    { path: '/products', label: 'محصولات', icon: Package },
    { path: '/categories', label: 'دسته‌بندی‌ها', icon: FolderTree },
    { path: '/customers', label: 'مشتریان', icon: Users },
    { path: '/checks', label: 'لیست چک‌ها', icon: FileCheck2 },
    { path: '/tips', label: 'انعام کارکنان', icon: HandCoins },
    { path: '/bank-cards', label: 'کارت‌های بانکی', icon: CreditCard },
    { path: '/shifts', label: 'مدیریت شیفت', icon: Clock },
    { path: '/expenses', label: 'هزینه‌ها', icon: Receipt },
    { path: '/backup', label: 'پشتیبان‌گیری', icon: Database },
    { path: '/reports', label: 'گزارش‌ها', icon: FileText },
    { path: '/settings', label: 'تنظیمات', icon: Settings },
]
export function Sidebar() {
    const location = useLocation()
    return (
        <aside className="print:hidden z-20 flex h-full w-19 shrink-0 flex-col border-l border-border bg-white md:w-58">
            <div className="flex h-19 shrink-0 items-center justify-center gap-3 border-b border-border px-2 py-2 md:px-4">
                <img
                    src={logo}
                    alt="ماهی جنوب"
                    className="max-h-full max-w-full object-contain"
                />
            </div>
            <nav className="flex-1 overflow-y-auto px-2 py-4 md:px-3">
                <p className="hidden px-3 pb-3 text-[10px] font-semibold tracking-wider text-muted-foreground md:block">منوی اصلی</p>
                <ul className="space-y-1.5">
                    {menuItems.map((item) => {
                        const Icon = item.icon
                        const isActive = item.path === '/' ? location.pathname === '/' : location.pathname === item.path || location.pathname.startsWith(item.path + '/')
                        return <li key={item.path}><Link to={item.path} title={item.label} aria-current={isActive ? 'page' : undefined}
                            className={cn('group flex min-h-11 items-center justify-center gap-3 rounded-xl px-2 text-[13px] font-medium transition-colors md:justify-start md:px-3',
                                isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-sidebar-foreground hover:bg-secondary')}>
                            <Icon className="h-[18px] w-[18px] shrink-0" /><span className="hidden md:block">{item.label}</span>
                        </Link></li>
                    })}
                </ul>
            </nav>
            <div className="hidden border-t border-border p-4 md:block"><div className="rounded-xl bg-secondary/70 p-3"><p className="text-xs font-semibold">ماهی جنوب</p><p className="mt-1 text-[10px] text-muted-foreground">نسخه مدیریت فروشگاه</p></div></div>
        </aside>
    )
}
