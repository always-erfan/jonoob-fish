import { registerProductHandlers } from './product.handlers'
import { registerCategoryHandlers } from './category.handlers'
import { registerCustomerHandlers } from './customer.handlers'
import { registerBankCardHandlers } from './bank-card.handlers'
import { registerUserHandlers } from './user.handlers'
import { registerShiftHandlers } from './shift.handlers'
import { registerExpenseHandlers } from './expense.handlers'
import { registerActivityLogHandlers } from './activity-log.handlers'
import { registerInvoiceHandlers } from './invoice.handlers'
import { registerPaymentHandlers } from './payment.handlers'
import { registerInventoryMovementHandlers } from './inventory-movement.handlers'
import { registerReportHandlers } from './report.handlers'
import { registerScaleHandlers } from './scale.handlers'
import { registerSettingHandlers } from './setting.handlers'
import { registerBackupHandlers } from './backup.handlers'
import { registerCreditHandlers } from './credit.handlers'
import { registerCheckHandlers } from './check.handlers'
import { registerTipHandlers } from './tip.handlers'

export const registerIpcHandlers = (): void => {
  registerProductHandlers()
  registerCategoryHandlers()
  registerCustomerHandlers()
  registerBankCardHandlers()
  registerUserHandlers()
  registerShiftHandlers()
  registerExpenseHandlers()
  registerActivityLogHandlers()
  registerInvoiceHandlers()
  registerPaymentHandlers()
  registerInventoryMovementHandlers()
  registerReportHandlers()
  registerScaleHandlers()
  registerSettingHandlers()
  registerBackupHandlers()
  registerCreditHandlers()
  registerCheckHandlers()
  registerTipHandlers()
}
