import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    BarChart,
    Bar,
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'
import { reportService } from '@/services/report.service'
import { productService } from '@/services/product.service'
import {
    TrendingUp,
    DollarSign,
    ShoppingCart,
    Package,
    AlertTriangle,
} from 'lucide-react'
import { logger } from '@/utils/logger'

export function DashboardPage() {
    const [selectedPeriod, setSelectedPeriod] = useState<string>('today')
    const [salesData, setSalesData] = useState<any[]>([])
    const [paymentData, setPaymentData] = useState<any[]>([])
    const [topProducts, setTopProducts] = useState<any[]>([])
    const [stats, setStats] = useState({
        totalSales: 0,
        totalInvoices: 0,
        totalCash: 0,
        totalCard: 0,
        totalCredit: 0,
        totalExpenses: 0,
        lowStockCount: 0,
    })
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        loadDashboardData()
    }, [selectedPeriod])

    const loadDashboardData = async () => {
        setIsLoading(true)
        try {
            const today = new Date()
            let startDate: Date
            const endDate: Date = today

            switch (selectedPeriod) {
                case 'today':
                    startDate = today
                    break
                case 'week':
                    startDate = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
                    break
                case 'month':
                    startDate = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
                    break
                case 'year':
                    startDate = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000)
                    break
                default:
                    startDate = today
            }

            const startDateStr = startDate.toISOString().split('T')[0]
            const endDateStr = endDate.toISOString().split('T')[0]

            // Load sales by date range
            const salesByDate = await reportService.getSalesByDateRange(startDateStr, endDateStr)
            setSalesData(
                salesByDate.map((item: any) => ({
                    date: new Date(item.date).toLocaleDateString('fa-IR', {
                        month: 'short',
                        day: 'numeric',
                    }),
                    sales: item.total_sales,
                    invoices: item.total_invoices,
                }))
            )

            // Load top selling products
            const topSelling = await reportService.getTopSellingProducts(startDateStr, endDateStr, 5)
            setTopProducts(topSelling || [])

            // Load low stock products
            const lowStockProducts = await productService.getLowStock()
            setStats((prev) => ({
                ...prev,
                lowStockCount: lowStockProducts.length,
            }))

            // Calculate totals
            const totalSales = salesByDate.reduce((sum: number, item: any) => sum + item.total_sales, 0)
            const totalInvoices = salesByDate.reduce(
                (sum: number, item: any) => sum + item.total_invoices,
                0
            )

            setStats((prev) => ({
                ...prev,
                totalSales,
                totalInvoices,
            }))

            // Simulate payment breakdown (in real app, fetch from backend)
            setPaymentData([
                { name: 'نقدی', value: totalSales * 0.3, color: '#10b981' },
                { name: 'کارتی', value: totalSales * 0.6, color: '#3b82f6' },
                { name: 'نسیه', value: totalSales * 0.1, color: '#f59e0b' },
            ])
        } catch (error) {
            logger.error('Failed to load dashboard data', error)
        } finally {
            setIsLoading(false)
        }
    }

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('fa-IR').format(price)
    }

    const statCards = [
        {
            title: 'فروش کل',
            value: formatPrice(stats.totalSales),
            description: 'تومان',
            icon: DollarSign,
            color: 'text-green-600',
            bgColor: 'bg-green-50',
        },
        {
            title: 'تعداد فاکتور',
            value: stats.totalInvoices.toLocaleString('fa-IR'),
            description: 'فاکتور',
            icon: ShoppingCart,
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
        },
        {
            title: 'موجودی کم',
            value: stats.lowStockCount.toLocaleString('fa-IR'),
            description: 'محصول',
            icon: AlertTriangle,
            color: 'text-orange-600',
            bgColor: 'bg-orange-50',
        },
        {
            title: 'روند فروش',
            value: '+۱۲٪',
            description: 'نسبت به دوره قبل',
            icon: TrendingUp,
            color: 'text-purple-600',
            bgColor: 'bg-purple-50',
        },
    ]

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">داشبورد</h1>
                    <p className="text-muted-foreground">نمای کلی از عملکرد فروشگاه</p>
                </div>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="today">امروز</SelectItem>
                        <SelectItem value="week">هفته گذشته</SelectItem>
                        <SelectItem value="month">ماه گذشته</SelectItem>
                        <SelectItem value="year">سال گذشته</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {statCards.map((stat, index) => {
                    const Icon = stat.icon
                    return (
                        <Card key={index}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                                <div className={`${stat.bgColor} p-2 rounded-lg`}>
                                    <Icon className={`h-5 w-5 ${stat.color}`} />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stat.value}</div>
                                <p className="text-xs text-muted-foreground">{stat.description}</p>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Sales Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>روند فروش</CardTitle>
                        <CardDescription>مبلغ فروش در طول دوره انتخابی</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={salesData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip
                                    formatter={(value: any) => [formatPrice(value), 'فروش']}
                                    labelFormatter={(label) => `تاریخ: ${label}`}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="sales"
                                    stroke="#dc2626"
                                    strokeWidth={2}
                                    name="فروش (تومان)"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Payment Methods Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>روش‌های پرداخت</CardTitle>
                        <CardDescription>تفکیک فروش بر اساس روش پرداخت</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={paymentData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {paymentData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: any) => formatPrice(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Top Products & Invoices Chart */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Top Selling Products */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5" />
                            محصولات پرفروش
                        </CardTitle>
                        <CardDescription>۵ محصول برتر بر اساس فروش</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={topProducts} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis dataKey="product_name" type="category" width={100} />
                                <Tooltip formatter={(value: any) => formatPrice(value)} />
                                <Bar dataKey="total_sales" fill="#dc2626" name="فروش (تومان)" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Invoices Trend */}
                <Card>
                    <CardHeader>
                        <CardTitle>تعداد فاکتورها</CardTitle>
                        <CardDescription>تعداد فاکتورهای صادر شده در طول دوره</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={salesData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="invoices" fill="#3b82f6" name="تعداد فاکتور" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}