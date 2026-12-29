// import { ipcMain } from 'electron'
// import { scaleService } from '../services/scale.service'
// import type { ScaleConfig } from '../../shared/types'

// export const registerScaleHandlers = (): void => {
//   ipcMain.handle('scale:getStatus', () => {
//     return { success: true, data: scaleService.getStatus() }
//   })

//   ipcMain.handle('scale:connect', async () => {
//     return await scaleService.connect()
//   })

//   ipcMain.handle('scale:disconnect', async () => {
//     return await scaleService.disconnect()
//   })

//   ipcMain.handle('scale:getWeight', () => {
//     return { success: true, data: { weight: scaleService.getWeight() } }
//   })

//   ipcMain.handle('scale:isStable', () => {
//     return { success: true, data: { stable: scaleService.isStable() } }
//   })

//   ipcMain.handle('scale:getConfig', () => {
//     return { success: true, data: scaleService.getConfig() }
//   })

//   ipcMain.handle('scale:setConfig', (_event, config: ScaleConfig) => {
//     scaleService.setConfig(config)
//     return { success: true }
//   })

//   ipcMain.handle('scale:isSimulatorMode', () => {
//     return { success: true, data: { isSimulator: scaleService.isSimulatorMode() } }
//   })

//   // Simulator-specific methods
//   ipcMain.handle('scale:simulatorSetWeight', (_event, weight: number) => {
//     scaleService.simulatorSetWeight(weight)
//     return { success: true }
//   })

//   ipcMain.handle('scale:simulatorSetInstantWeight', (_event, weight: number) => {
//     scaleService.simulatorSetInstantWeight(weight)
//     return { success: true }
//   })

//   ipcMain.handle('scale:simulatorUnstable', () => {
//     scaleService.simulatorUnstable()
//     return { success: true }
//   })

//   ipcMain.handle('scale:simulatorError', (_event, message: string) => {
//     scaleService.simulatorError(message)
//     return { success: true }
//   })

//   ipcMain.handle('scale:simulatorClearError', () => {
//     scaleService.simulatorClearError()
//     return { success: true }
//   })
// }

// src/main/ipc/scale.handlers.ts (آپدیت)

import { ipcMain, BrowserWindow } from 'electron'
import { scaleService } from '../services/scale.service'
import { settingService } from '../services/setting.service'
import type { ScaleConfig, ScaleStatus, ScaleWeightData } from '../../shared/types'

let mainWindow: BrowserWindow | null = null

export const setMainWindow = (win: BrowserWindow): void => {
  mainWindow = win
}

export const registerScaleHandlers = (): void => {
  const savedSettings = settingService.getScaleSettings()
  if (savedSettings.success && savedSettings.data) {
    scaleService.setConfig(savedSettings.data)
  }

  // Register listeners to forward events to renderer
  scaleService.onWeightChange((data: ScaleWeightData) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('scale:weightChanged', data)
    }
  })

  scaleService.onStatusChange((status: ScaleStatus) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('scale:statusChanged', status)
    }
  })

  ipcMain.handle('scale:getStatus', () => {
    return { success: true, data: scaleService.getStatus() }
  })

  ipcMain.handle('scale:connect', async () => {
    return await scaleService.connect()
  })

  ipcMain.handle('scale:disconnect', async () => {
    return await scaleService.disconnect()
  })

  ipcMain.handle('scale:getWeight', () => {
    return { success: true, data: { weight: scaleService.getWeight() } }
  })

  ipcMain.handle('scale:isStable', () => {
    return { success: true, data: { stable: scaleService.isStable() } }
  })

  ipcMain.handle('scale:getConfig', () => {
    return { success: true, data: scaleService.getConfig() }
  })

  ipcMain.handle('scale:setConfig', (_event, config: ScaleConfig) => {
    const saved = settingService.setScaleSettings(config)
    if (!saved.success) return saved

    const normalized = settingService.getScaleSettings()
    if (normalized.success && normalized.data) {
      scaleService.setConfig(normalized.data)
    }

    return { success: true }
  })

  ipcMain.handle('scale:listPorts', async () => {
    try {
      return { success: true, data: await scaleService.listPorts() }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list serial ports'
      }
    }
  })

  ipcMain.handle('scale:isSimulatorMode', () => {
    return { success: true, data: { isSimulator: scaleService.isSimulatorMode() } }
  })

  // Simulator-specific methods
  ipcMain.handle('scale:simulatorSetWeight', (_event, weight: number) => {
    scaleService.simulatorSetWeight(weight)
    return { success: true }
  })

  ipcMain.handle('scale:simulatorSetInstantWeight', (_event, weight: number) => {
    scaleService.simulatorSetInstantWeight(weight)
    return { success: true }
  })

  ipcMain.handle('scale:simulatorUnstable', () => {
    scaleService.simulatorUnstable()
    return { success: true }
  })

  ipcMain.handle('scale:simulatorError', (_event, message: string) => {
    scaleService.simulatorError(message)
    return { success: true }
  })

  ipcMain.handle('scale:simulatorClearError', () => {
    scaleService.simulatorClearError()
    return { success: true }
  })
}
