import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export function POSPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">صندوق فروش</h1>
                <p className="text-muted-foreground">ثبت فروش و مدیریت سبد خرید</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>محصولات</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">لیست محصولات اینجا نمایش داده میشه</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>سبد خرید</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>ماهی شیر (۱.۵ کیلو)</span>
                                <span>۱,۲۷۵,۰۰۰</span>
                            </div>
                        </div>
                        <div className="border-t pt-4">
                            <div className="flex justify-between text-lg font-bold">
                                <span>مجموع:</span>
                                <span className="text-primary">۱,۲۷۵,۰۰۰</span>
                            </div>
                        </div>
                        <Button className="w-full" size="lg">
                            ثبت فاکتور
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}