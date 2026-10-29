import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ReportsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">گزارش‌ها</h1>
                <p className="text-muted-foreground">گزارش‌های فروش و مالی</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>گزارش فروش</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">گزارش‌ها اینجا نمایش داده میشن</p>
                </CardContent>
            </Card>
        </div>
    )
}