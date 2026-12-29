export interface BackupInfo {
    filename: string
    filepath: string
    size: number
    created_at: string
}

export function formatBackupSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
