import { ipcMain } from 'electron'
import { backupService } from '../services/backup.service'

export const registerBackupHandlers = (): void => {
  ipcMain.handle('backup:create', () => backupService.createBackup())
  ipcMain.handle('backup:list', () => backupService.listBackups())
  ipcMain.handle('backup:restore', (_event, filename: string) =>
    backupService.restoreBackup(filename)
  )
  ipcMain.handle('backup:delete', (_event, filename: string) =>
    backupService.deleteBackup(filename)
  )
  ipcMain.handle('backup:getDir', () => backupService.getBackupDir())
  ipcMain.handle('backup:export', (_event, exportPath: string) =>
    backupService.exportBackup(exportPath)
  )
}
