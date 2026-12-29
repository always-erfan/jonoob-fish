import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/libs/format'
import { AlertTriangle, DollarSign, ShoppingCart, TrendingUp } from 'lucide-react'

interface DashboardStatCardsProps {
    totalSales: number
    totalInvoices: number
    lowStockCount: number
}

export function DashboardStatCards({ totalSales, totalInvoices, lowStockCount }: DashboardStatCardsProps) {
    const cards = [
        { title: 'فروش کل', value: formatPrice(totalSales), description: 'تومان', icon: DollarSign, color: 'text-green-600', bgColor: 'bg-green-50' },
        { title: 'تعداد فاکتور', value: totalInvoices.toLocaleString('fa-IR'), description: 'فاکتور', icon: ShoppingCart, color: 'text-blue-600', bgColor: 'bg-blue-50' },
        { title: 'موجودی کم', value: lowStockCount.toLocaleString('fa-IR'), description: 'محصول', icon: AlertTriangle, color: 'text-orange-600', bgColor: 'bg-orange-50' },
        { title: 'روند فروش', value: '+۱۲٪', description: 'نسبت به دوره قبل', icon: TrendingUp, color: 'text-purple-600', bgColor: 'bg-purple-50' }
    ]
    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {cards.map((stat) => {
                const Icon = stat.icon
                return (
                    <Card key={stat.title}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                            <div className={`${stat.bgColor} rounded-lg p-2`}><Icon className={`h-5 w-5 ${stat.color}`} /></div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stat.value}</div>
                            <p className="text-xs text-muted-foreground">{stat.description}</p>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}
