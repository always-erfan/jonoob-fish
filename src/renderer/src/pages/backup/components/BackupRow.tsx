import { Button } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/libs/format'
import { Download, Trash2, Upload } from 'lucide-react'
import { formatBackupSize, type BackupInfo } from '../helpers'

interface BackupRowProps {
    backup: BackupInfo
    isBusy: boolean
    onRestore: (backup: BackupInfo) => void
    onDownload: (backup: BackupInfo) => void
    onDelete: (filename: string) => void
}

export function BackupRow({
    backup,
    isBusy,
    onRestore,
    onDownload,
    onDelete,
}: BackupRowProps) {
    return (
        <TableRow>
            <TableCell className="font-mono text-sm text-right!">{backup.filename}</TableCell>
            <TableCell>{formatBackupSize(backup.size)}</TableCell>
            <TableCell>{formatDateTime(backup.created_at)}</TableCell>
            <TableCell>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => onRestore(backup)}>
                        <Upload className="ml-2 h-4 w-4" />
                        بازیابی
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => onDownload(backup)}
                    >
                        <Download className="ml-2 h-4 w-4" />
                        دانلود
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(backup.filename)}
                        className="text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    )
}
