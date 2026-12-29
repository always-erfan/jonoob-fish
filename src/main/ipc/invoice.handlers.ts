import { ipcMain } from 'electron'
import {
  invoiceService,
  type CompleteInvoiceData,
  type VoidInvoiceData
} from '../services/invoice.service'
import type { CreateInvoiceInput, CreateInvoiceItemInput, InvoiceItem, UpdateInvoiceInput } from '../../shared/types'

export const registerInvoiceHandlers = (): void => {
  ipcMain.handle('invoices:getAll', () => invoiceService.getAll())
  ipcMain.handle('invoices:list', (_event, params) => invoiceService.getPaginated(params ?? {}))
  ipcMain.handle('invoices:getDetails', (_event, id: number) => invoiceService.getDetails(id))
  ipcMain.handle('invoices:getById', (_event, id: number) => invoiceService.getById(id))
  ipcMain.handle('invoices:getByNumber', (_event, invoiceNumber: string) =>
    invoiceService.getByNumber(invoiceNumber)
  )
  ipcMain.handle('invoices:getByShift', (_event, shiftId: number) =>
    invoiceService.getByShift(shiftId)
  )
  ipcMain.handle('invoices:getCompletedByShift', (_event, shiftId: number) =>
    invoiceService.getCompletedByShift(shiftId)
  )
  ipcMain.handle('invoices:search', (_event, query: string) => invoiceService.search(query))
  ipcMain.handle('invoices:create', (_event, data: CreateInvoiceInput) =>
    invoiceService.create(data)
  )
  ipcMain.handle('invoices:complete', (_event, data: CompleteInvoiceData) =>
    invoiceService.complete(data)
  )
  ipcMain.handle('invoices:void', (_event, data: VoidInvoiceData) => invoiceService.void(data))
  ipcMain.handle('invoices:delete', (_event, invoiceId: number) =>
    invoiceService.delete(invoiceId)
  )
  ipcMain.handle('invoices:update', (_event, data: UpdateInvoiceInput) => invoiceService.update(data))
  ipcMain.handle('invoices:getShiftTotals', (_event, shiftId: number) =>
    invoiceService.getShiftTotals(shiftId)
  )

  // Invoice items
  ipcMain.handle('invoices:addItem', (_event, data: CreateInvoiceItemInput) =>
    invoiceService.addItem(data)
  )
  ipcMain.handle('invoices:updateItem', (_event, itemId: number, data: Partial<InvoiceItem>) =>
    invoiceService.updateItem(itemId, data)
  )
  ipcMain.handle('invoices:removeItem', (_event, itemId: number) =>
    invoiceService.removeItem(itemId)
  )
  ipcMain.handle('invoices:getItems', (_event, invoiceId: number) =>
    invoiceService.getItems(invoiceId)
  )
  ipcMain.handle('invoices:getInvoiceTotal', (_event, invoiceId: number) =>
    invoiceService.getInvoiceTotal(invoiceId)
  )
}
