import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/common/EmptyState'
import { FileText } from 'lucide-react'

export function ReportEmptyCard() {
    return (
        <Card>
            <CardContent className="py-4">
                <EmptyState
                    icon={<FileText className="h-6 w-6" />}
                    title="یک شیفت را انتخاب کنید تا گزارش آن نمایش داده شود"
                />
            </CardContent>
        </Card>
    )
}
