import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/libs/utils'
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    FolderTree,
    Users,
    CreditCard,
    FileText,
    Settings,
} from 'lucide-react'

const menuItems = [
    { path: '/', label: 'داشبورد', icon: LayoutDashboard },
    { path: '/pos', label: 'صندوق', icon: ShoppingCart },
    { path: '/products', label: 'محصولات', icon: Package },
    { path: '/categories', label: 'دسته‌بندی‌ها', icon: FolderTree },
    { path: '/customers', label: 'مشتریان', icon: Users },
    { path: '/bank-cards', label: 'کارت‌های بانکی', icon: CreditCard },
    { path: '/reports', label: 'گزارش‌ها', icon: FileText },
    { path: '/settings', label: 'تنظیمات', icon: Settings },
]

export function Sidebar() {
    const location = useLocation()

    return (
        <aside className="w-64 border-l border-border bg-sidebar">
            <div className="flex h-16 items-center border-b border-border px-6">
                <h1 className="text-xl font-bold text-primary">ماهی جنوب</h1>
            </div>
            <nav className="p-4">
                <ul className="space-y-2">
                    {menuItems.map((item) => {
                        const Icon = item.icon
                        const isActive = location.pathname === item.path
                        return (
                            <li key={item.path}>
                                <Link
                                    to={item.path}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                                        isActive
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-sidebar-foreground hover:bg-sidebar-accent'
                                    )}
                                >
                                    <Icon className="h-5 w-5" />
                                    {item.label}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </nav>
        </aside>
    )
}