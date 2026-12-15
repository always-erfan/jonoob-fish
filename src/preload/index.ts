import { contextBridge, ipcRenderer } from 'electron'
import type {
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateCustomerInput,
  UpdateCustomerInput,
  CreateBankCardInput,
  UpdateBankCardInput,
  CreateUserInput,
  UpdateUserInput,
  OpenShiftInput,
  CloseShiftInput,
  CreateExpenseInput,
  Expense,
  CreateActivityLogInput,
  CreateInvoiceInput,
  CreateInvoiceItemInput,
  InvoiceItem,
  GenerateShiftReportInput,
  CreditSettlementInput
} from '../shared/types'
import type { CompleteInvoiceData, VoidInvoiceData } from '../main/services/invoice.service'
import type { ScaleConfig, ScaleStatus, ScaleWeightData } from '../shared/types'
import type {
  PosConfig,
  PosPaymentRequest,
  PosPaymentResult,
  PosSerialFrame,
  PosStatus
} from '../shared/types'
import type { StoreSettings } from '../main/services/setting.service'

const api = {
  products: {
    getAll: () => ipcRenderer.invoke('products:getAll'),
    getAllActive: () => ipcRenderer.invoke('products:getAllActive'),
    getById: (id: number) => ipcRenderer.invoke('products:getById', id),
    getByCategory: (categoryId: number) => ipcRenderer.invoke('products:getByCategory', categoryId),
    getByBarcode: (barcode: string) => ipcRenderer.invoke('products:getByBarcode', barcode),
    search: (query: string) => ipcRenderer.invoke('products:search', query),
    getLowStock: () => ipcRenderer.invoke('products:getLowStock'),
    create: (data: CreateProductInput) => ipcRenderer.invoke('products:create', data),
    update: (id: number, data: UpdateProductInput) =>
      ipcRenderer.invoke('products:update', id, data),
    reduceStock: (productId: number, quantity: number) =>
      ipcRenderer.invoke('products:reduceStock', productId, quantity),
    setStock: (productId: number, newStock: number) =>
      ipcRenderer.invoke('products:setStock', productId, newStock),
    deactivate: (id: number) => ipcRenderer.invoke('products:deactivate', id),
    activate: (id: number) => ipcRenderer.invoke('products:activate', id)
  },

  categories: {
    getAll: () => ipcRenderer.invoke('categories:getAll'),
    getAllActive: () => ipcRenderer.invoke('categories:getAllActive'),
    getById: (id: number) => ipcRenderer.invoke('categories:getById', id),
    create: (data: CreateCategoryInput) => ipcRenderer.invoke('categories:create', data),
    update: (id: number, data: UpdateCategoryInput) =>
      ipcRenderer.invoke('categories:update', id, data),
    deactivate: (id: number) => ipcRenderer.invoke('categories:deactivate', id),
    activate: (id: number) => ipcRenderer.invoke('categories:activate', id)
  },

  customers: {
    getAll: () => ipcRenderer.invoke('customers:getAll'),
    getAllActive: () => ipcRenderer.invoke('customers:getAllActive'),
    getById: (id: number) => ipcRenderer.invoke('customers:getById', id),
    getByPhone: (phone: string) => ipcRenderer.invoke('customers:getByPhone', phone),
    search: (query: string) => ipcRenderer.invoke('customers:search', query),
    getDebtors: () => ipcRenderer.invoke('customers:getDebtors'),
    create: (data: CreateCustomerInput) => ipcRenderer.invoke('customers:create', data),
    update: (id: number, data: UpdateCustomerInput) =>
      ipcRenderer.invoke('customers:update', id, data),
    updateCredit: (customerId: number, amount: number) =>
      ipcRenderer.invoke('customers:updateCredit', customerId, amount),
    settleCredit: (customerId: number) => ipcRenderer.invoke('customers:settleCredit', customerId),
    deactivate: (id: number) => ipcRenderer.invoke('customers:deactivate', id),
    activate: (id: number) => ipcRenderer.invoke('customers:activate', id)
  },

  bankCards: {
    getAll: () => ipcRenderer.invoke('bankCards:getAll'),
    getAllActive: () => ipcRenderer.invoke('bankCards:getAllActive'),
    getById: (id: number) => ipcRenderer.invoke('bankCards:getById', id),
    create: (data: CreateBankCardInput) => ipcRenderer.invoke('bankCards:create', data),
    update: (id: number, data: UpdateBankCardInput) =>
      ipcRenderer.invoke('bankCards:update', id, data),
    deactivate: (id: number) => ipcRenderer.invoke('bankCards:deactivate', id),
    activate: (id: number) => ipcRenderer.invoke('bankCards:activate', id)
  },

  users: {
    getAll: () => ipcRenderer.invoke('users:getAll'),
    getAllActive: () => ipcRenderer.invoke('users:getAllActive'),
    getById: (id: number) => ipcRenderer.invoke('users:getById', id),
    create: (data: CreateUserInput) => ipcRenderer.invoke('users:create', data),
    update: (id: number, data: UpdateUserInput) => ipcRenderer.invoke('users:update', id, data),
    updatePassword: (id: number, newPasswordHash: string) =>
      ipcRenderer.invoke('users:updatePassword', id, newPasswordHash),
    deactivate: (id: number) => ipcRenderer.invoke('users:deactivate', id),
    activate: (id: number) => ipcRenderer.invoke('users:activate', id)
  },

  shifts: {
    getAll: () => ipcRenderer.invoke('shifts:getAll'),
    getById: (id: number) => ipcRenderer.invoke('shifts:getById', id),
    getOpenShift: () => ipcRenderer.invoke('shifts:getOpenShift'),
    getUserShifts: (userId: number) => ipcRenderer.invoke('shifts:getUserShifts', userId),
    open: (data: OpenShiftInput) => ipcRenderer.invoke('shifts:open', data),
    close: (shiftId: number, data: CloseShiftInput) =>
      ipcRenderer.invoke('shifts:close', shiftId, data)
  },

  expenses: {
    getAll: () => ipcRenderer.invoke('expenses:getAll'),
    getByShift: (shiftId: number) => ipcRenderer.invoke('expenses:getByShift', shiftId),
    getById: (id: number) => ipcRenderer.invoke('expenses:getById', id),
    create: (data: CreateExpenseInput) => ipcRenderer.invoke('expenses:create', data),
    update: (id: number, data: Partial<Expense>) => ipcRenderer.invoke('expenses:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('expenses:delete', id),
    getTotalByShift: (shiftId: number) => ipcRenderer.invoke('expenses:getTotalByShift', shiftId)
  },

  activityLogs: {
    getAll: (limit?: number) => ipcRenderer.invoke('activityLogs:getAll', limit),
    getByUser: (userId: number, limit?: number) =>
      ipcRenderer.invoke('activityLogs:getByUser', userId, limit),
    getByShift: (shiftId: number, limit?: number) =>
      ipcRenderer.invoke('activityLogs:getByShift', shiftId, limit),
    log: (data: CreateActivityLogInput) => ipcRenderer.invoke('activityLogs:log', data)
  },

  invoices: {
    getAll: () => ipcRenderer.invoke('invoices:getAll'),
    getById: (id: number) => ipcRenderer.invoke('invoices:getById', id),
    getByNumber: (invoiceNumber: string) =>
      ipcRenderer.invoke('invoices:getByNumber', invoiceNumber),
    getByShift: (shiftId: number) => ipcRenderer.invoke('invoices:getByShift', shiftId),
    getCompletedByShift: (shiftId: number) =>
      ipcRenderer.invoke('invoices:getCompletedByShift', shiftId),
    search: (query: string) => ipcRenderer.invoke('invoices:search', query),
    create: (data: CreateInvoiceInput) => ipcRenderer.invoke('invoices:create', data),
    complete: (data: CompleteInvoiceData) => ipcRenderer.invoke('invoices:complete', data),
    void: (data: VoidInvoiceData) => ipcRenderer.invoke('invoices:void', data),
    getShiftTotals: (shiftId: number) => ipcRenderer.invoke('invoices:getShiftTotals', shiftId),
    addItem: (data: CreateInvoiceItemInput) => ipcRenderer.invoke('invoices:addItem', data),
    updateItem: (itemId: number, data: Partial<InvoiceItem>) =>
      ipcRenderer.invoke('invoices:updateItem', itemId, data),
    removeItem: (itemId: number) => ipcRenderer.invoke('invoices:removeItem', itemId),
    getItems: (invoiceId: number) => ipcRenderer.invoke('invoices:getItems', invoiceId),
    getInvoiceTotal: (invoiceId: number) =>
      ipcRenderer.invoke('invoices:getInvoiceTotal', invoiceId)
  },

  payments: {
    getAll: () => ipcRenderer.invoke('payments:getAll'),
    getByInvoice: (invoiceId: number) => ipcRenderer.invoke('payments:getByInvoice', invoiceId),
    getByCustomer: (customerId: number) => ipcRenderer.invoke('payments:getByCustomer', customerId),
    getByBankCard: (bankCardId: number) => ipcRenderer.invoke('payments:getByBankCard', bankCardId),
    deleteByInvoice: (invoiceId: number) =>
      ipcRenderer.invoke('payments:deleteByInvoice', invoiceId),
    getTotalByMethod: (method: string, startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('payments:getTotalByMethod', method, startDate, endDate),
    getTotalByBankCard: (bankCardId: number, startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('payments:getTotalByBankCard', bankCardId, startDate, endDate)
  },

  inventoryMovements: {
    getAll: () => ipcRenderer.invoke('inventoryMovements:getAll'),
    getByProduct: (productId: number) =>
      ipcRenderer.invoke('inventoryMovements:getByProduct', productId),
    getByType: (type: string) => ipcRenderer.invoke('inventoryMovements:getByType', type),
    getNetMovement: (productId: number, startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('inventoryMovements:getNetMovement', productId, startDate, endDate),
    getProductMovementsSummary: (productId: number) =>
      ipcRenderer.invoke('inventoryMovements:getProductMovementsSummary', productId)
  },
  reports: {
    generateShiftReport: (input: GenerateShiftReportInput) =>
      ipcRenderer.invoke('reports:generateShiftReport', input),
    getDailySummary: (date: string) => ipcRenderer.invoke('reports:getDailySummary', date),
    getSalesByDateRange: (startDate: string, endDate: string) =>
      ipcRenderer.invoke('reports:getSalesByDateRange', startDate, endDate),
    getTopSellingProducts: (startDate?: string, endDate?: string, limit?: number) =>
      ipcRenderer.invoke('reports:getTopSellingProducts', startDate, endDate, limit)
  },
  scale: {
    getStatus: () => ipcRenderer.invoke('scale:getStatus'),
    connect: () => ipcRenderer.invoke('scale:connect'),
    disconnect: () => ipcRenderer.invoke('scale:disconnect'),
    getWeight: () => ipcRenderer.invoke('scale:getWeight'),
    isStable: () => ipcRenderer.invoke('scale:isStable'),
    getConfig: () => ipcRenderer.invoke('scale:getConfig'),
    setConfig: (config: ScaleConfig) => ipcRenderer.invoke('scale:setConfig', config),
    isSimulatorMode: () => ipcRenderer.invoke('scale:isSimulatorMode'),

    // Simulator methods
    simulatorSetWeight: (weight: number) => ipcRenderer.invoke('scale:simulatorSetWeight', weight),
    simulatorSetInstantWeight: (weight: number) =>
      ipcRenderer.invoke('scale:simulatorSetInstantWeight', weight),
    simulatorUnstable: () => ipcRenderer.invoke('scale:simulatorUnstable'),
    simulatorError: (message: string) => ipcRenderer.invoke('scale:simulatorError', message),
    simulatorClearError: () => ipcRenderer.invoke('scale:simulatorClearError'),

    // Event listeners
    onWeightChange: (callback: (data: ScaleWeightData) => void) => {
      ipcRenderer.on('scale:weightChanged', (_event, data) => callback(data))
    },
    onStatusChange: (callback: (status: ScaleStatus) => void) => {
      ipcRenderer.on('scale:statusChanged', (_event, status) => callback(status))
    },
    removeAllListeners: () => {
      ipcRenderer.removeAllListeners('scale:weightChanged')
      ipcRenderer.removeAllListeners('scale:statusChanged')
    }
  },
  pos: {
    getStatus: () => ipcRenderer.invoke('pos:getStatus'),
    connect: () => ipcRenderer.invoke('pos:connect'),
    disconnect: () => ipcRenderer.invoke('pos:disconnect'),
    getConfig: () => ipcRenderer.invoke('pos:getConfig'),
    setConfig: (config: PosConfig) => ipcRenderer.invoke('pos:setConfig', config),
    getDevices: () => ipcRenderer.invoke('pos:getDevices'),
    getProtocols: () => ipcRenderer.invoke('pos:getProtocols'),
    getFrames: (limit?: number) => ipcRenderer.invoke('pos:getFrames', limit),
    clearFrames: () => ipcRenderer.invoke('pos:clearFrames'),
    sendRaw: (hex: string) => ipcRenderer.invoke('pos:sendRaw', hex),
    startPayment: (request: PosPaymentRequest) =>
      ipcRenderer.invoke('pos:startPayment', request),
    cancelPayment: () => ipcRenderer.invoke('pos:cancelPayment'),
    getActivePayment: () => ipcRenderer.invoke('pos:getActivePayment'),

    // Simulator methods
    simulatorInjectRx: (hex: string) => ipcRenderer.invoke('pos:simulatorInjectRx', hex),
    simulatorError: (message: string) => ipcRenderer.invoke('pos:simulatorError', message),
    simulatorClearError: () => ipcRenderer.invoke('pos:simulatorClearError'),

    // Event listeners
    onFrame: (callback: (frame: PosSerialFrame) => void) => {
      ipcRenderer.on('pos:frame', (_event, frame) => callback(frame))
    },
    onStatusChange: (callback: (status: PosStatus) => void) => {
      ipcRenderer.on('pos:statusChanged', (_event, status) => callback(status))
    },
    onPaymentChange: (callback: (payment: PosPaymentResult) => void) => {
      ipcRenderer.on('pos:paymentChanged', (_event, payment) => callback(payment))
    },
    removeAllListeners: () => {
      ipcRenderer.removeAllListeners('pos:frame')
      ipcRenderer.removeAllListeners('pos:statusChanged')
      ipcRenderer.removeAllListeners('pos:paymentChanged')
    }
  },
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    getByKey: (key: string) => ipcRenderer.invoke('settings:getByKey', key),
    get: (key: string, defaultValue?: string) =>
      ipcRenderer.invoke('settings:get', key, defaultValue),
    set: (key: string, value: string, description?: string) =>
      ipcRenderer.invoke('settings:set', key, value, description),
    getStoreSettings: () => ipcRenderer.invoke('settings:getStoreSettings'),
    setStoreSettings: (settings: Partial<StoreSettings>) =>
      ipcRenderer.invoke('settings:setStoreSettings', settings),
    delete: (key: string) => ipcRenderer.invoke('settings:delete', key),
    initDefaults: () => ipcRenderer.invoke('settings:initDefaults')
  },

  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    list: () => ipcRenderer.invoke('backup:list'),
    restore: (filename: string) => ipcRenderer.invoke('backup:restore', filename),
    delete: (filename: string) => ipcRenderer.invoke('backup:delete', filename),
    getDir: () => ipcRenderer.invoke('backup:getDir'),
    export: (exportPath: string) => ipcRenderer.invoke('backup:export', exportPath)
  },
  credit: {
    getCreditInvoices: (customerId: number) => ipcRenderer.invoke('credit:getCreditInvoices', customerId),
    getCustomerLedger: (customerId: number) => ipcRenderer.invoke('credit:getCustomerLedger', customerId),
    getCustomerBalance: (customerId: number) => ipcRenderer.invoke('credit:getCustomerBalance', customerId),
    receivePayment: (input: CreditSettlementInput) => ipcRenderer.invoke('credit:receivePayment', input),
    getSettlementsByShift: (shiftId: number) => ipcRenderer.invoke('credit:getSettlementsByShift', shiftId),
    getDebtors: () => ipcRenderer.invoke('credit:getDebtors')
  }
}

contextBridge.exposeInMainWorld('api', api)
