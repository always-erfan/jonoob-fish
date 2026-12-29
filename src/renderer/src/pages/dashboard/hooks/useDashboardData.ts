import { useEffect, useState } from 'react'
import { reportService } from '@/services/report.service'
import { productService } from '@/services/product.service'
import { logger } from '@/utils/logger'

export function useDashboardData() {
    const [selectedPeriod, setSelectedPeriod] = useState('today')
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
        lowStockCount: 0
    })
    const [isLoading, setIsLoading] = useState(false)

    const loadDashboardData = async () => {
        setIsLoading(true)
        try {
            const today = new Date()
            const days = selectedPeriod === 'week' ? 7 : selectedPeriod === 'month' ? 30 : selectedPeriod === 'year' ? 365 : 0
            const startDate = new Date(today.getTime() - days * 24 * 60 * 60 * 1000)
            const startDateStr = startDate.toISOString().split('T')[0]
            const endDateStr = today.toISOString().split('T')[0]
            const salesByDate = await reportService.getSalesByDateRange(startDateStr, endDateStr)
            setSalesData(salesByDate.map((item: any) => ({
                date: new Date(item.date).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' }),
                sales: item.total_sales,
                invoices: item.total_invoices
            })))
            setTopProducts(await reportService.getTopSellingProducts(startDateStr, endDateStr, 5) || [])
            const lowStockProducts = await productService.getLowStock()
            const totalSales = salesByDate.reduce((sum: number, item: any) => sum + item.total_sales, 0)
            const totalInvoices = salesByDate.reduce((sum: number, item: any) => sum + item.total_invoices, 0)
            setStats((prev) => ({ ...prev, lowStockCount: lowStockProducts.length, totalSales, totalInvoices }))
            setPaymentData([
                { name: 'نقدی', value: totalSales * 0.3, color: '#10b981' },
                { name: 'کارتی', value: totalSales * 0.6, color: '#3b82f6' },
                { name: 'نسیه', value: totalSales * 0.1, color: '#f59e0b' }
            ])
        } catch (error) {
            logger.error('Failed to load dashboard data', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => { void loadDashboardData() }, [selectedPeriod])

    return { selectedPeriod, setSelectedPeriod, salesData, paymentData, topProducts, stats, isLoading }
}
