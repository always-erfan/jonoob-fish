import { app, dialog, type BrowserWindow } from 'electron'
import path from 'path'
import fs from 'fs'
import Database from 'better-sqlite3'
import { closeDatabase, reopenDatabase } from '../database'
import type { ServiceResult } from './service-result'

export interface BackupInfo {
  filename: string
  filepath: string
  size: number
  created_at: string
}

const BACKUP_PREFIX = 'backup-'
const PRE_RESTORE_PREFIX = 'pre-restore-'
const BACKUP_EXTENSION = '.db'

export class BackupService {
  private mainWindow: BrowserWindow | null = null

  setMainWindow(window: BrowserWindow | null): void {
    this.mainWindow = window
  }

  private getBackupFolderPath(): string {
    const backupDir = path.join(this.getUserDataPath(), 'backups')
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }
    return backupDir
  }

  private getUserDataPath(): string {
    return app.getPath('userData')
  }

  private getDbPath(): string {
    return path.join(this.getUserDataPath(), 'mahy-jonoub.db')
  }

  private buildTimestamp(): string {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  }

  /**
   * Resolve a backup filename inside the backup folder and reject any path
   * traversal attempt coming from the renderer.
   */
  private resolveBackupPath(filename: string): string | null {
    if (!filename || filename !== path.basename(filename)) return null
    if (!filename.endsWith(BACKUP_EXTENSION)) return null
    return path.join(this.getBackupFolderPath(), filename)
  }

  /**
   * Snapshot the live database using SQLite's VACUUM INTO. Unlike a raw
   * file copy this is transactionally consistent and includes data that is
   * still sitting in the WAL file.
   */
  private snapshotDatabase(destination: string): void {
    const db = new Database(this.getDbPath(), { fileMustExist: true })
    try {
      db.pragma('busy_timeout = 5000')
      if (fs.existsSync(destination)) fs.unlinkSync(destination)
      db.prepare('VACUUM INTO ?').run(destination)
    } finally {
      db.close()
    }
  }

  private assertValidDatabase(filePath: string): void {
    const db = new Database(filePath, { readonly: true, fileMustExist: true })
    try {
      const result = db.pragma('integrity_check', { simple: true })
      if (result !== 'ok') {
        throw new Error(`Backup integrity check failed: ${String(result)}`)
      }
      const hasTables = db
        .prepare("SELECT count(*) as count FROM sqlite_master WHERE type = 'table'")
        .get() as { count: number } | undefined
      if (!hasTables || hasTables.count === 0) {
        throw new Error('Backup file does not contain any tables')
      }
    } finally {
      db.close()
    }
  }

  private describeBackup(filePath: string): BackupInfo {
    const stats = fs.statSync(filePath)
    return {
      filename: path.basename(filePath),
      filepath: filePath,
      size: stats.size,
      created_at: stats.birthtime.toISOString()
    }
  }

  createBackup(): ServiceResult<BackupInfo> {
    try {
      const dbPath = this.getDbPath()
      const backupDir = this.getBackupFolderPath()

      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Database file not found' }
      }

      const filename = `${BACKUP_PREFIX}${this.buildTimestamp()}${BACKUP_EXTENSION}`
      const backupPath = path.join(backupDir, filename)

      this.snapshotDatabase(backupPath)
      this.assertValidDatabase(backupPath)

      return {
        success: true,
        data: this.describeBackup(backupPath)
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
        const isKnownBackup =
          file.startsWith(BACKUP_PREFIX) || file.startsWith(PRE_RESTORE_PREFIX)
        if (isKnownBackup && file.endsWith(BACKUP_EXTENSION)) {
          const filepath = path.join(backupDir, file)
          backups.push(this.describeBackup(filepath))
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
      const backupPath = this.resolveBackupPath(filename)
      const dbPath = this.getDbPath()

      if (!backupPath || !fs.existsSync(backupPath)) {
        return { success: false, error: 'Backup file not found' }
      }

      // Validate the backup before touching the live database
      this.assertValidDatabase(backupPath)

      // Create a snapshot of the current database before restoring (skip if the
      // database file does not exist yet)
      if (fs.existsSync(dbPath)) {
        const preRestoreBackup = path.join(
          backupDir,
          `${PRE_RESTORE_PREFIX}${this.buildTimestamp()}${BACKUP_EXTENSION}`
        )
        this.snapshotDatabase(preRestoreBackup)
      }

      // Close the live SQLite connection so the file can be swapped safely
      closeDatabase()

      // Remove any stale WAL/SHM files so SQLite does not replay old writes
      // against the restored database file.
      for (const suffix of ['-wal', '-shm']) {
        const sidecar = `${dbPath}${suffix}`
        if (fs.existsSync(sidecar)) fs.unlinkSync(sidecar)
      }

      // Restore through a temp file + rename for an atomic swap.
      const tempPath = `${dbPath}.restore-${Date.now()}`
      fs.copyFileSync(backupPath, tempPath)
      fs.renameSync(tempPath, dbPath)

      // Reopen the connection against the restored file so the running app
      // continues with the restored data without a manual restart.
      reopenDatabase()

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deleteBackup(filename: string): ServiceResult {
    try {
      const backupPath = this.resolveBackupPath(filename)

      if (!backupPath || !fs.existsSync(backupPath)) {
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

  /**
   * Copy a stored backup to a user-chosen location (Save dialog).
   */
  async downloadBackup(filename: string): Promise<ServiceResult<{ filepath: string }>> {
    try {
      const backupPath = this.resolveBackupPath(filename)

      if (!backupPath || !fs.existsSync(backupPath)) {
        return { success: false, error: 'Backup file not found' }
      }

      const options = {
        title: 'ذخیره نسخه پشتیبان',
        defaultPath: path.join(app.getPath('downloads'), filename),
        filters: [{ name: 'SQLite Database', extensions: ['db'] }]
      }
      const result = this.mainWindow
        ? await dialog.showSaveDialog(this.mainWindow, options)
        : await dialog.showSaveDialog(options)

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'CANCELLED' }
      }

      fs.copyFileSync(backupPath, result.filePath)

      return { success: true, data: { filepath: result.filePath } }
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

      if (!fs.existsSync(exportPath)) {
        fs.mkdirSync(exportPath, { recursive: true })
      }

      const filename = `mahy-jonoub-backup-${this.buildTimestamp()}${BACKUP_EXTENSION}`
      const fullPath = path.join(exportPath, filename)

      this.snapshotDatabase(fullPath)
      this.assertValidDatabase(fullPath)

      return {
        success: true,
        data: this.describeBackup(fullPath)
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const backupService = new BackupService()
