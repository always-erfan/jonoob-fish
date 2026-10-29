import { ipcMain } from 'electron'
import { paymentService } from '../services/payment.service'

export const registerPaymentHandlers = (): void => {
  ipcMain.handle('payments:getAll', () => paymentService.getAll())
  ipcMain.handle('payments:getByInvoice', (_event, invoiceId: number) =>
    paymentService.getByInvoice(invoiceId)
  )
  ipcMain.handle('payments:getByCustomer', (_event, customerId: number) =>
    paymentService.getByCustomer(customerId)
  )
  ipcMain.handle('payments:getByBankCard', (_event, bankCardId: number) =>
    paymentService.getByBankCard(bankCardId)
  )
  ipcMain.handle('payments:deleteByInvoice', (_event, invoiceId: number) =>
    paymentService.deleteByInvoice(invoiceId)
  )
  ipcMain.handle(
    'payments:getTotalByMethod',
    (_event, method: string, startDate?: string, endDate?: string) =>
      paymentService.getTotalByMethod(method, startDate, endDate)
  )
  ipcMain.handle(
    'payments:getTotalByBankCard',
    (_event, bankCardId: number, startDate?: string, endDate?: string) =>
      paymentService.getTotalByBankCard(bankCardId, startDate, endDate)
  )
}
