import { ipcMain } from 'electron'
import { creditService } from '../services/credit.service'
import type { CreditSettlementInput } from '../../shared/types'

export const registerCreditHandlers = (): void => {
    ipcMain.handle('credit:getCreditInvoices', (_event, customerId: number) => {
        return creditService.getCreditInvoices(customerId)
    })

    ipcMain.handle('credit:getCustomerLedger', (_event, customerId: number) => {
        return creditService.getCustomerLedger(customerId)
    })

    ipcMain.handle('credit:getCustomerBalance', (_event, customerId: number) => {
        return creditService.getCustomerBalance(customerId)
    })

    ipcMain.handle('credit:receivePayment', (_event, input: CreditSettlementInput) => {
        return creditService.receiveCreditPayment(input)
    })

    ipcMain.handle('credit:getSettlementsByShift', (_event, shiftId: number) => {
        return creditService.getSettlementsByShift(shiftId)
    })

    ipcMain.handle('credit:getDebtors', () => {
        return creditService.getDebtors()
    })
}