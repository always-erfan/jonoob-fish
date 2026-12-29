import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import type { BackupInfo } from '../helpers'
import { BackupRow } from './BackupRow'

interface BackupsTableProps {
    backups: BackupInfo[]
    isLoading: boolean
    busyFilename: string | null
    onRestore: (backup: BackupInfo) => void
    onDownload: (backup: BackupInfo) => void
    onDelete: (filename: string) => void
}

export function BackupsTable({
    backups,
    isLoading,
    busyFilename,
    onRestore,
    onDownload,
    onDelete,
}: BackupsTableProps) {
    return (
        <div className="data-table-shell">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>نام فایل</TableHead>
                        <TableHead>حجم</TableHead>
                        <TableHead>تاریخ ایجاد</TableHead>
                        <TableHead className="w-[150px]">عملیات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center py-8">
                                در حال بارگذاری...
                            </TableCell>
                        </TableRow>
                    ) : backups.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center py-8">
                                هیچ پشتیبانی وجود ندارد
                            </TableCell>
                        </TableRow>
                    ) : (
                        backups.map((backup) => (
                            <BackupRow
                                key={backup.filename}
                                backup={backup}
                                isBusy={busyFilename === backup.filename}
                                onRestore={onRestore}
                                onDownload={onDownload}
                                onDelete={onDelete}
                            />
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
