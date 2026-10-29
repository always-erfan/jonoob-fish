import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function DashboardPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">داشبورد</h1>
                <p className="text-muted-foreground">نمای کلی از وضعیت فروشگاه</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader>
                        <CardTitle>فروش امروز</CardTitle>
                        <CardDescription>مجموع فروش</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-primary">۱۲,۵۰۰,۰۰۰</div>
                        <p className="text-sm text-muted-foreground">تومان</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>تعداد فاکتور</CardTitle>
                        <CardDescription>امروز</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">۲۴</div>
                        <p className="text-sm text-muted-foreground">فاکتور</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>مشتریان فعال</CardTitle>
                        <CardDescription>این ماه</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">۱۵۶</div>
                        <p className="text-sm text-muted-foreground">مشتری</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>موجودی کم</CardTitle>
                        <CardDescription>نیاز به سفارش</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-destructive">۸</div>
                        <p className="text-sm text-muted-foreground">محصول</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}