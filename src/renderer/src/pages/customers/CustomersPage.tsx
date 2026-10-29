import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function CustomersPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">مشتریان</h1>
                <p className="text-muted-foreground">مدیریت مشتریان و حساب‌ها</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>لیست مشتریان</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">جدول مشتریان اینجا نمایش داده میشه</p>
                </CardContent>
            </Card>
        </div>
    )
}