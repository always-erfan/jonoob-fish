import { ipcMain } from 'electron'
import { settingService, type StoreSettings } from '../services/setting.service'

export const registerSettingHandlers = (): void => {
  ipcMain.handle('settings:getAll', () => settingService.getAll())
  ipcMain.handle('settings:getByKey', (_event, key: string) => settingService.getByKey(key))
  ipcMain.handle('settings:get', (_event, key: string, defaultValue?: string) =>
    settingService.get(key, defaultValue)
  )
  ipcMain.handle('settings:set', (_event, key: string, value: string, description?: string) =>
    settingService.set(key, value, description)
  )
  ipcMain.handle('settings:getStoreSettings', () => settingService.getStoreSettings())
  ipcMain.handle('settings:setStoreSettings', (_event, settings: Partial<StoreSettings>) =>
    settingService.setStoreSettings(settings)
  )
  ipcMain.handle('settings:delete', (_event, key: string) => settingService.delete(key))
  ipcMain.handle('settings:initDefaults', () => settingService.initDefaults())
}
