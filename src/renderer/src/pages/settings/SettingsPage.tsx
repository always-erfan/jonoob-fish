import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SettingsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">تنظیمات</h1>
                <p className="text-muted-foreground">تنظیمات سیستم و فروشگاه</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>تنظیمات عمومی</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">تنظیمات اینجا نمایش داده میشه</p>
                </CardContent>
            </Card>
        </div>
    )
}