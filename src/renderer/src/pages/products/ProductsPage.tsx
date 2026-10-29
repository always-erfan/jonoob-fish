import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

export function ProductsPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">محصولات</h1>
                    <p className="text-muted-foreground">مدیریت محصولات فروشگاه</p>
                </div>
                <Button>
                    <Plus className="ml-2 h-4 w-4" />
                    محصول جدید
                </Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>لیست محصولات</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">جدول محصولات اینجا نمایش داده میشه</p>
                </CardContent>
            </Card>
        </div>
    )
}