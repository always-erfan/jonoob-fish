import { ipcMain, BrowserWindow } from 'electron'
import { posService } from '../services/pos.service'
import type {
  PosConfig,
  PosPaymentRequest,
  PosPaymentResult,
  PosSerialFrame,
  PosStatus
} from '../../shared/types'

let mainWindow: BrowserWindow | null = null

export const setPosMainWindow = (win: BrowserWindow): void => {
  mainWindow = win
}

const sendToRenderer = (channel: string, payload: unknown): void => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload)
  }
}

export const registerPosHandlers = (): void => {
  posService.onFrame((frame: PosSerialFrame) => {
    sendToRenderer('pos:frame', frame)
  })

  posService.onStatusChange((status: PosStatus) => {
    sendToRenderer('pos:statusChanged', status)
  })

  posService.onPaymentChange((payment: PosPaymentResult) => {
    sendToRenderer('pos:paymentChanged', payment)
  })

  ipcMain.handle('pos:getStatus', () => {
    return { success: true, data: posService.getStatus() }
  })

  ipcMain.handle('pos:connect', async () => {
    return await posService.connect()
  })

  ipcMain.handle('pos:disconnect', async () => {
    return await posService.disconnect()
  })

  ipcMain.handle('pos:getConfig', () => {
    return { success: true, data: posService.getConfig() }
  })

  ipcMain.handle('pos:setConfig', (_event, config: PosConfig) => {
    return posService.setConfig(config)
  })

  ipcMain.handle('pos:getDevices', () => {
    return { success: true, data: posService.getDevices() }
  })

  ipcMain.handle('pos:getProtocols', () => {
    return { success: true, data: posService.getProtocols() }
  })

  ipcMain.handle('pos:getFrames', (_event, limit?: number) => {
    return { success: true, data: posService.getFrames(limit) }
  })

  ipcMain.handle('pos:clearFrames', () => {
    posService.clearFrames()
    return { success: true }
  })

  ipcMain.handle('pos:sendRaw', async (_event, hex: string) => {
    return await posService.sendRaw(hex)
  })

  ipcMain.handle('pos:startPayment', async (_event, request: PosPaymentRequest) => {
    return await posService.startPayment(request)
  })

  ipcMain.handle('pos:cancelPayment', async () => {
    return await posService.cancelPayment()
  })

  ipcMain.handle('pos:getActivePayment', () => {
    return { success: true, data: posService.getActivePayment() }
  })

  ipcMain.handle('pos:simulatorInjectRx', (_event, hex: string) => {
    return posService.simulatorInjectRx(hex)
  })

  ipcMain.handle('pos:simulatorError', (_event, message: string) => {
    return posService.simulatorError(message)
  })

  ipcMain.handle('pos:simulatorClearError', () => {
    return posService.simulatorClearError()
  })
}
