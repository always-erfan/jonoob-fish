import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import { reportService } from '../services/report.service'
import type { GenerateShiftReportInput } from '../../shared/types'

export const registerReportHandlers = (): void => {
  ipcMain.handle('reports:generateShiftReport', (_event, input: GenerateShiftReportInput) =>
    reportService.generateShiftReport(input)
  )

  ipcMain.handle('reports:getDailySummary', (_event, date: string) =>
    reportService.getDailySummary(date)
  )

  ipcMain.handle('reports:getSalesByDateRange', (_event, startDate: string, endDate: string) =>
    reportService.getSalesByDateRange(startDate, endDate)
  )

  ipcMain.handle(
    'reports:getTopSellingProducts',
    (_event, startDate?: string, endDate?: string, limit?: number) =>
      reportService.getTopSellingProducts(startDate, endDate, limit)
  )

  ipcMain.handle('reports:exportShiftReportPdf', async (event, defaultFileName?: string) => {
    try {
      const pdfBuffer = await event.sender.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        landscape: false,
        preferCSSPageSize: true,
        margins: { top: 0, right: 0, bottom: 0, left: 0 }
      })

      const safeName = path
        .basename(defaultFileName || 'shift-report.pdf')
        .replace(/[\\/:*?"<>|]+/g, '-')
      const fileName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`
      const parentWindow = BrowserWindow.fromWebContents(event.sender)
      const options = {
        title: 'ذخیره گزارش روزانه صندوق',
        defaultPath: path.join(app.getPath('downloads'), fileName),
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      }
      const result = parentWindow
        ? await dialog.showSaveDialog(parentWindow, options)
        : await dialog.showSaveDialog(options)

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'CANCELLED' }
      }

      fs.writeFileSync(result.filePath, pdfBuffer)
      return { success: true, data: { filepath: result.filePath } }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'خطا در ذخیره خروجی PDF'
      }
    }
  })
}
