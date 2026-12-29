import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { backupService } from '@/services/backup.service'
import type { BackupInfo } from '../helpers'

export function useBackups() {
    const [backups, setBackups] = useState<BackupInfo[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isCreating, setIsCreating] = useState(false)
    const [backupDir, setBackupDir] = useState<string>('')
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false)
    const [backupToRestore, setBackupToRestore] = useState<BackupInfo | null>(null)
    const [busyFilename, setBusyFilename] = useState<string | null>(null)

    const loadBackups = useCallback(async () => {
        setIsLoading(true)
        const data = await backupService.list()
        setBackups(data)
        setIsLoading(false)
    }, [])

    const loadBackupDir = useCallback(async () => {
        const dir = await backupService.getDir()
        if (dir) setBackupDir(dir)
    }, [])

    useEffect(() => {
        void loadBackups()
        void loadBackupDir()
    }, [loadBackups, loadBackupDir])

    const handleCreateBackup = useCallback(async () => {
        setIsCreating(true)
        const backup = await backupService.create()
        setIsCreating(false)
        if (backup) {
            void loadBackups()
        }
    }, [loadBackups])

    const handleRestore = useCallback((backup: BackupInfo) => {
        setBackupToRestore(backup)
        setRestoreDialogOpen(true)
    }, [])

    const confirmRestore = useCallback(async () => {
        if (!backupToRestore) return
        const success = await backupService.restore(backupToRestore.filename)
        if (success) {
            toast.info('داده‌ها بازیابی شد. صفحه در حال بازنشانی است...')
            window.location.reload()
        }
        setRestoreDialogOpen(false)
        setBackupToRestore(null)
    }, [backupToRestore])

    const handleDownload = useCallback(async (backup: BackupInfo) => {
        setBusyFilename(backup.filename)
        await backupService.download(backup.filename)
        setBusyFilename(null)
    }, [])

    const handleDelete = useCallback(
        async (filename: string) => {
            await backupService.delete(filename)
            void loadBackups()
        },
        [loadBackups]
    )

    return {
        backups,
        isLoading,
        isCreating,
        backupDir,
        restoreDialogOpen,
        setRestoreDialogOpen,
        busyFilename,
        handleCreateBackup,
        handleRestore,
        confirmRestore,
        handleDownload,
        handleDelete,
    }
}
