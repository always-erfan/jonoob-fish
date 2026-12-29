import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { Database, RefreshCw } from 'lucide-react'
import { BackupsTable } from './components/BackupsTable'
import { BackupStorageCard } from './components/BackupStorageCard'
import { RestoreConfirmDialog } from './components/RestoreConfirmDialog'
import { useBackups } from './hooks/useBackups'

export function BackupPage() {
    const backup = useBackups()

    return (
        <div className="space-y-6">
            <PageHeader
                title="پشتیبان‌گیری"
                description="مدیریت پشتیبان‌های دیتابیس"
                actions={
                    <Button
                        onClick={() => void backup.handleCreateBackup()}
                        disabled={backup.isCreating}
                    >
                        {backup.isCreating ? (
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
                }
            />

            <BackupStorageCard backupDir={backup.backupDir} />

            <BackupsTable
                backups={backup.backups}
                isLoading={backup.isLoading}
                busyFilename={backup.busyFilename}
                onRestore={backup.handleRestore}
                onDownload={(item) => void backup.handleDownload(item)}
                onDelete={(filename) => void backup.handleDelete(filename)}
            />

            <RestoreConfirmDialog
                open={backup.restoreDialogOpen}
                onOpenChange={backup.setRestoreDialogOpen}
                onConfirm={backup.confirmRestore}
            />
        </div>
    )
}
