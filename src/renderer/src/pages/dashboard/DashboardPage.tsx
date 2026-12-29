import { useDashboardData } from './hooks/useDashboardData'
import { DashboardHeader } from './components/DashboardHeader'
import { DashboardStatCards } from './components/DashboardStatCards'
import { DashboardCharts } from './components/DashboardCharts'

export function DashboardPage() {
    const data = useDashboardData()
    return (
        <div className="space-y-6">
            <DashboardHeader period={data.selectedPeriod} onPeriodChange={data.setSelectedPeriod} />
            <DashboardStatCards
                totalSales={data.stats.totalSales}
                totalInvoices={data.stats.totalInvoices}
                lowStockCount={data.stats.lowStockCount}
            />
            <DashboardCharts salesData={data.salesData} paymentData={data.paymentData} topProducts={data.topProducts} />
        </div>
    )
}
