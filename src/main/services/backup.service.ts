import { app } from 'electron'
import path from 'path'
import fs from 'fs'
import type { ServiceResult } from './service-result'

export interface BackupInfo {
  filename: string
  filepath: string
  size: number
  created_at: string
}

export class BackupService {
  private getBackupFolderPath(): string {
    const backupDir = path.join(app.getPath('userData'), 'backups')
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }
    return backupDir
  }

  private getDbPath(): string {
    return path.join(app.getPath('userData'), 'mahy-jonoub.db')
  }

  createBackup(): ServiceResult<BackupInfo> {
    try {
      const dbPath = this.getDbPath()
      const backupDir = this.getBackupFolderPath()

      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Database file not found' }
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
      const filename = `backup-${timestamp}.db`
      const backupPath = path.join(backupDir, filename)

      fs.copyFileSync(dbPath, backupPath)

      const stats = fs.statSync(backupPath)

      return {
        success: true,
        data: {
          filename,
          filepath: backupPath,
          size: stats.size,
          created_at: stats.birthtime.toISOString()
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  listBackups(): ServiceResult<BackupInfo[]> {
    try {
      const backupDir = this.getBackupFolderPath()

      if (!fs.existsSync(backupDir)) {
        return { success: true, data: [] }
      }

      const files = fs.readdirSync(backupDir)
      const backups: BackupInfo[] = []

      for (const file of files) {
        if (file.startsWith('backup-') && file.endsWith('.db')) {
          const filepath = path.join(backupDir, file)
          const stats = fs.statSync(filepath)
          backups.push({
            filename: file,
            filepath,
            size: stats.size,
            created_at: stats.birthtime.toISOString()
          })
        }
      }

      // Sort by creation date (newest first)
      backups.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

      return { success: true, data: backups }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  restoreBackup(filename: string): ServiceResult {
    try {
      const backupDir = this.getBackupFolderPath()
      const backupPath = path.join(backupDir, filename)
      const dbPath = this.getDbPath()

      if (!fs.existsSync(backupPath)) {
        return { success: false, error: 'Backup file not found' }
      }

      // Create a backup of current database before restoring
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
      const preRestoreBackup = path.join(backupDir, `pre-restore-${timestamp}.db`)
      fs.copyFileSync(dbPath, preRestoreBackup)

      // Restore the backup
      fs.copyFileSync(backupPath, dbPath)

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deleteBackup(filename: string): ServiceResult {
    try {
      const backupDir = this.getBackupFolderPath()
      const backupPath = path.join(backupDir, filename)

      if (!fs.existsSync(backupPath)) {
        return { success: false, error: 'Backup file not found' }
      }

      fs.unlinkSync(backupPath)

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getBackupDir(): ServiceResult<{ path: string }> {
    try {
      return { success: true, data: { path: this.getBackupFolderPath() } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  exportBackup(exportPath: string): ServiceResult<BackupInfo> {
    try {
      const dbPath = this.getDbPath()

      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Database file not found' }
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
      const filename = `mahy-jonoub-backup-${timestamp}.db`
      const fullPath = path.join(exportPath, filename)

      fs.copyFileSync(dbPath, fullPath)

      const stats = fs.statSync(fullPath)

      return {
        success: true,
        data: {
          filename,
          filepath: fullPath,
          size: stats.size,
          created_at: stats.birthtime.toISOString()
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const backupService = new BackupService()
