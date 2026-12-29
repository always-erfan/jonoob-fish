import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/libs/format'
import { Package } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface DashboardChartsProps {
    salesData: any[]
    paymentData: any[]
    topProducts: any[]
}

function ChartCard({ title, description, children }: { title: React.ReactNode; description: string; children: React.ReactNode }) {
    return (
        <Card>
            <CardHeader><CardTitle>{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}

export function DashboardCharts({ salesData, paymentData, topProducts }: DashboardChartsProps) {
    return (
        <>
            <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="روند فروش" description="مبلغ فروش در طول دوره انتخابی">
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={salesData}>
                            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis />
                            <Tooltip formatter={(value: any) => [formatPrice(value), 'فروش']} labelFormatter={(label) => `تاریخ: ${label}`} />
                            <Legend /><Line type="monotone" dataKey="sales" stroke="#dc2626" strokeWidth={2} name="فروش (تومان)" />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>
                <ChartCard title="روش‌های پرداخت" description="تفکیک فروش بر اساس روش پرداخت">
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={paymentData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`} outerRadius={100} fill="#8884d8" dataKey="value">
                                {paymentData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                            </Pie>
                            <Tooltip formatter={(value: any) => formatPrice(value)} />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title={<span className="flex items-center gap-2"><Package className="h-5 w-5" />محصولات پرفروش</span>} description="۵ محصول برتر بر اساس فروش">
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={topProducts} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" /><XAxis type="number" /><YAxis dataKey="product_name" type="category" width={100} />
                            <Tooltip formatter={(value: any) => formatPrice(value)} /><Bar dataKey="total_sales" fill="#dc2626" name="فروش (تومان)" />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
                <ChartCard title="تعداد فاکتورها" description="تعداد فاکتورهای صادر شده در طول دوره">
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={salesData}>
                            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis /><Tooltip />
                            <Bar dataKey="invoices" fill="#3b82f6" name="تعداد فاکتور" />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
        </>
    )
}
