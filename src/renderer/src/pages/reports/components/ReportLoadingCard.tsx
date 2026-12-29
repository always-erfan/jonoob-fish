import { Card, CardContent } from '@/components/ui/card'

export function ReportLoadingCard() {
    return (
        <Card>
            <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">در حال بارگذاری گزارش...</p>
            </CardContent>
        </Card>
    )
}
