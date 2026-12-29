import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HardDrive } from 'lucide-react'

interface BackupStorageCardProps {
    backupDir: string
}

export function BackupStorageCard({ backupDir }: BackupStorageCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <HardDrive className="h-5 w-5" />
                    محل ذخیره‌سازی
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground font-mono" dir="ltr">
                    {backupDir || '...'}
                </p>
            </CardContent>
        </Card>
    )
}
