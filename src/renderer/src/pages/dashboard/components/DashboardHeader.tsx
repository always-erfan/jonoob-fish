import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface DashboardHeaderProps {
    period: string
    onPeriodChange: (value: string) => void
}

export function DashboardHeader({ period, onPeriodChange }: DashboardHeaderProps) {
    return (
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold">داشبورد</h1>
                <p className="text-muted-foreground">نمای کلی از عملکرد فروشگاه</p>
            </div>
            <Select value={period} onValueChange={onPeriodChange}>
                <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="today">امروز</SelectItem>
                    <SelectItem value="week">هفته گذشته</SelectItem>
                    <SelectItem value="month">ماه گذشته</SelectItem>
                    <SelectItem value="year">سال گذشته</SelectItem>
                </SelectContent>
            </Select>
        </div>
    )
}
