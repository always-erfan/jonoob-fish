import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { backupService } from '@/services/backup.service'
import { toast } from 'sonner'
import { Database, Download, Trash2, RefreshCw, HardDrive, Upload } from 'lucide-react'



interface BackupInfo {
    filename: string
    filepath: string
    size: number
    created_at: string
}

export function BackupPage() {
    const [backups, setBackups] = useState<BackupInfo[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isCreating, setIsCreating] = useState(false)
    const [backupDir, setBackupDir] = useState<string>('')
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false)
    const [backupToRestore, setBackupToRestore] = useState<BackupInfo | null>(null)
    const [busyFilename, setBusyFilename] = useState<string | null>(null)

    useEffect(() => {
        loadBackups()
        loadBackupDir()
    }, [])

    const loadBackupDir = async () => {
        const dir = await backupService.getDir()
        if (dir) setBackupDir(dir)
    }

    const loadBackups = async () => {
        setIsLoading(true)
        const data = await backupService.list()
        setBackups(data)
        setIsLoading(false)
    }

    const handleCreateBackup = async () => {
        setIsCreating(true)
        const backup = await backupService.create()
        setIsCreating(false)
        if (backup) {
            loadBackups()
        }
    }

    const handleRestore = (backup: BackupInfo) => {
        setBackupToRestore(backup)
        setRestoreDialogOpen(true)
    }

    const confirmRestore = async () => {
        if (backupToRestore) {
            const success = await backupService.restore(backupToRestore.filename)
            if (success) {
                toast.info('داده‌ها بازیابی شد. صفحه در حال بازنشانی است...')
                window.location.reload()
            }
            setRestoreDialogOpen(false)
            setBackupToRestore(null)
        }
    }

    const handleDownload = async (backup: BackupInfo) => {
        setBusyFilename(backup.filename)
        await backupService.download(backup.filename)
        setBusyFilename(null)
    }

    const handleDelete = async (filename: string) => {
        await backupService.delete(filename)
        loadBackups()
    }

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('fa-IR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">پشتیبان‌گیری</h1>
                    <p className="text-muted-foreground">مدیریت پشتیبان‌های دیتابیس</p>
                </div>
                <Button onClick={handleCreateBackup} disabled={isCreating}>
                    {isCreating ? (
                        <>
                            <RefreshCw className="ml-2 h-4 w-4 animate-spin" />
                            در حال ایجاد...
                        </>
                    ) : (
                        <>
                            <Database className="ml-2 h-4 w-4" />
                            ایجاد پشتیبان جدید
                        </>
                    )}
                </Button>
            </div>

            {/* Backup Directory */}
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

            {/* Backups Table */}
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
                                <TableRow key={backup.filename}>
                                    <TableCell className="font-mono text-sm text-right!">{backup.filename}</TableCell>
                                    <TableCell>{formatSize(backup.size)}</TableCell>
                                    <TableCell>{formatDate(backup.created_at)}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleRestore(backup)}
                                            >
                                                <Upload className="ml-2 h-4 w-4" />
                                                بازیابی
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={busyFilename === backup.filename}
                                                onClick={() => handleDownload(backup)}
                                            >
                                                <Download className="ml-2 h-4 w-4" />
                                                دانلود
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(backup.filename)}
                                                className="text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            با بازیابی این پشتیبان، تمام داده‌های فعلی با داده‌های پشتیبان جایگزین می‌شوند.
                            قبل از ادامه، یک پشتیبان از وضعیت فعلی ایجاد می‌شود.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmRestore}>بازیابی</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}