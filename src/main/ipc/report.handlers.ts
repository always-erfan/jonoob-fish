import { ipcMain } from 'electron'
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
}
