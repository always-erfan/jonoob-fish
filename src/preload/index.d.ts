import type {
  Product,
  Category,
  Customer,
  BankCard,
  User,
  Shift,
  Expense,
  ActivityLog,
  Invoice,
  InvoiceItem,
  Payment,
  InventoryMovement,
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
  ShiftListParams,
  ShiftListResult,
  ShiftDetail,
  CreateExpenseInput,
  CreateActivityLogInput,
  CreateInvoiceInput,
  CompleteInvoiceInput,
  CreateInvoiceItemInput,
  CreatePaymentInput,
  ShiftReport,
  GenerateShiftReportInput,
  CreditSettlementInput,
  CustomerTransaction,
  CustomerLedgerEntry,
  CreditInvoiceInfo,
  CustomerListParams,
  CustomerListResult,
  InvoiceListParams,
  InvoiceListResult,
  InvoiceDetail,
  UpdateInvoiceInput,
  Check,
  CheckListParams,
  CheckListResult,
  CheckSummary,
  CreateCheckInput,
  UpdateCheckInput,
  Tip,
  CreateTipInput,
  SettleTipInput,
  TipOverview
} from '../shared/types'
import type { ScaleConfig, ScalePortInfo, ScaleStatus, ScaleWeightData } from '../shared/types'

export interface ServiceResult<T = void> {
  success: boolean
  data?: T
  error?: string
}

export interface ProductsApi {
  getAll(): Promise<ServiceResult<Product[]>>
  getAllActive(): Promise<ServiceResult<Product[]>>
  getById(id: number): Promise<ServiceResult<Product>>
  getByCategory(categoryId: number): Promise<ServiceResult<Product[]>>
  getByBarcode(barcode: string): Promise<ServiceResult<Product>>
  search(query: string): Promise<ServiceResult<Product[]>>
  getLowStock(): Promise<ServiceResult<Product[]>>
  create(data: CreateProductInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateProductInput): Promise<ServiceResult>
  reduceStock(productId: number, quantity: number): Promise<ServiceResult>
  setStock(productId: number, newStock: number): Promise<ServiceResult>
  deactivate(id: number): Promise<ServiceResult>
  activate(id: number): Promise<ServiceResult>
}

export interface CategoriesApi {
  getAll(): Promise<ServiceResult<Category[]>>
  getAllActive(): Promise<ServiceResult<Category[]>>
  getById(id: number): Promise<ServiceResult<Category>>
  create(data: CreateCategoryInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateCategoryInput): Promise<ServiceResult>
  deactivate(id: number): Promise<ServiceResult>
  activate(id: number): Promise<ServiceResult>
}

export interface CustomersApi {
  getAll(): Promise<ServiceResult<Customer[]>>
  list(params?: CustomerListParams): Promise<ServiceResult<CustomerListResult>>
  getAllActive(): Promise<ServiceResult<Customer[]>>
  getById(id: number): Promise<ServiceResult<Customer>>
  getByPhone(phone: string): Promise<ServiceResult<Customer>>
  search(query: string): Promise<ServiceResult<Customer[]>>
  getDebtors(): Promise<ServiceResult<Customer[]>>
  create(data: CreateCustomerInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateCustomerInput): Promise<ServiceResult>
  updateCredit(customerId: number, amount: number): Promise<ServiceResult>
  settleCredit(customerId: number): Promise<ServiceResult>
  deactivate(id: number): Promise<ServiceResult>
  activate(id: number): Promise<ServiceResult>
}

export interface BankCardsApi {
  getAll(): Promise<ServiceResult<BankCard[]>>
  getAllActive(): Promise<ServiceResult<BankCard[]>>
  getById(id: number): Promise<ServiceResult<BankCard>>
  create(data: CreateBankCardInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateBankCardInput): Promise<ServiceResult>
  deactivate(id: number): Promise<ServiceResult>
  activate(id: number): Promise<ServiceResult>
}

export interface UsersApi {
  getAll(): Promise<ServiceResult<User[]>>
  getAllActive(): Promise<ServiceResult<User[]>>
  getById(id: number): Promise<ServiceResult<User>>
  create(data: CreateUserInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateUserInput): Promise<ServiceResult>
  updatePassword(id: number, newPasswordHash: string): Promise<ServiceResult>
  deactivate(id: number): Promise<ServiceResult>
  activate(id: number): Promise<ServiceResult>
}

export interface ShiftsApi {
  getAll(): Promise<ServiceResult<Shift[]>>
  list(params?: ShiftListParams): Promise<ServiceResult<ShiftListResult>>
  getDetails(id: number): Promise<ServiceResult<ShiftDetail>>
  getById(id: number): Promise<ServiceResult<Shift>>
  getOpenShift(): Promise<ServiceResult<Shift>>
  getUserShifts(userId: number): Promise<ServiceResult<Shift[]>>
  open(data: OpenShiftInput): Promise<ServiceResult<{ id: number }>>
  close(shiftId: number, data: CloseShiftInput): Promise<ServiceResult>
}

export interface ExpensesApi {
  getAll(): Promise<ServiceResult<Expense[]>>
  getByShift(shiftId: number): Promise<ServiceResult<Expense[]>>
  getById(id: number): Promise<ServiceResult<Expense>>
  create(data: CreateExpenseInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: Partial<Expense>): Promise<ServiceResult>
  delete(id: number): Promise<ServiceResult>
  getTotalByShift(shiftId: number): Promise<ServiceResult<{ total: number }>>
}

export interface ActivityLogsApi {
  getAll(limit?: number): Promise<ServiceResult<ActivityLog[]>>
  getByUser(userId: number, limit?: number): Promise<ServiceResult<ActivityLog[]>>
  getByShift(shiftId: number, limit?: number): Promise<ServiceResult<ActivityLog[]>>
  log(data: CreateActivityLogInput): Promise<ServiceResult<{ id: number }>>
}

export interface CompleteInvoiceData {
  invoice_id: number
  totals: CompleteInvoiceInput
  payments: CreatePaymentInput[]
  customer_credit_amount?: number
}

export interface VoidInvoiceData {
  invoice_id: number
  reason?: string
}

export interface InvoicesApi {
  getAll(): Promise<ServiceResult<Invoice[]>>
  list(params?: InvoiceListParams): Promise<ServiceResult<InvoiceListResult>>
  getDetails(id: number): Promise<ServiceResult<InvoiceDetail>>
  getById(id: number): Promise<ServiceResult<Invoice>>
  getByNumber(invoiceNumber: string): Promise<ServiceResult<Invoice>>
  getByShift(shiftId: number): Promise<ServiceResult<Invoice[]>>
  getCompletedByShift(shiftId: number): Promise<ServiceResult<Invoice[]>>
  search(query: string): Promise<ServiceResult<Invoice[]>>
  create(data: CreateInvoiceInput): Promise<ServiceResult<{ id: number; invoice_number: string }>>
  complete(data: CompleteInvoiceData): Promise<ServiceResult>
  void(data: VoidInvoiceData): Promise<ServiceResult>
  delete(invoiceId: number): Promise<ServiceResult>
  update(data: UpdateInvoiceInput): Promise<ServiceResult<InvoiceDetail>>
  getShiftTotals(shiftId: number): Promise<
    ServiceResult<{
      total_invoices: number
      total_subtotal: number
      total_discount: number
      total_sales: number
    }>
  >
  addItem(data: CreateInvoiceItemInput): Promise<ServiceResult<{ id: number }>>
  updateItem(itemId: number, data: Partial<InvoiceItem>): Promise<ServiceResult>
  removeItem(itemId: number): Promise<ServiceResult>
  getItems(invoiceId: number): Promise<ServiceResult<InvoiceItem[]>>
  getInvoiceTotal(invoiceId: number): Promise<ServiceResult<{ total: number; item_count: number }>>
}

export interface PaymentsApi {
  getAll(): Promise<ServiceResult<Payment[]>>
  getByInvoice(invoiceId: number): Promise<ServiceResult<Payment[]>>
  getByCustomer(customerId: number): Promise<ServiceResult<Payment[]>>
  getByBankCard(bankCardId: number): Promise<ServiceResult<Payment[]>>
  deleteByInvoice(invoiceId: number): Promise<ServiceResult>
  getTotalByMethod(
    method: string,
    startDate?: string,
    endDate?: string
  ): Promise<ServiceResult<{ total: number }>>
  getTotalByBankCard(
    bankCardId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ServiceResult<{ total: number }>>
}

export interface InventoryMovementsApi {
  getAll(): Promise<ServiceResult<InventoryMovement[]>>
  getByProduct(productId: number): Promise<ServiceResult<InventoryMovement[]>>
  getByType(type: string): Promise<ServiceResult<InventoryMovement[]>>
  getNetMovement(
    productId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ServiceResult<{ net: number }>>
  getProductMovementsSummary(productId: number): Promise<
    ServiceResult<{
      total_in: number
      total_out: number
      net: number
    }>
  >
}

export interface ReportsApi {
  generateShiftReport(input: GenerateShiftReportInput): Promise<ServiceResult<ShiftReport>>
  getDailySummary(date: string): Promise<
    ServiceResult<{
      total_sales: number
      total_invoices: number
      total_cash: number
      total_card: number
      total_credit: number
      total_expenses: number
    }>
  >
  getSalesByDateRange(
    startDate: string,
    endDate: string
  ): Promise<
    ServiceResult<
      Array<{
        date: string
        total_sales: number
        total_invoices: number
      }>
    >
  >
  getTopSellingProducts(
    startDate?: string,
    endDate?: string,
    limit?: number
  ): Promise<
    ServiceResult<
      Array<{
        product_id: number
        product_name: string
        total_quantity: number
        total_sales: number
      }>
    >
  >
  exportShiftReportPdf(
    defaultFileName?: string
  ): Promise<ServiceResult<{ filepath: string }>>
}

export interface ScaleApi {
  getStatus(): Promise<ServiceResult<ScaleStatus>>
  connect(): Promise<{ success: boolean; error?: string }>
  disconnect(): Promise<{ success: boolean }>
  getWeight(): Promise<ServiceResult<{ weight: number }>>
  isStable(): Promise<ServiceResult<{ stable: boolean }>>
  getConfig(): Promise<ServiceResult<ScaleConfig>>
  setConfig(config: ScaleConfig): Promise<ServiceResult>
  listPorts(): Promise<ServiceResult<ScalePortInfo[]>>
  isSimulatorMode(): Promise<ServiceResult<{ isSimulator: boolean }>>

  // Simulator methods
  simulatorSetWeight(weight: number): Promise<ServiceResult>
  simulatorSetInstantWeight(weight: number): Promise<ServiceResult>
  simulatorUnstable(): Promise<ServiceResult>
  simulatorError(message: string): Promise<ServiceResult>
  simulatorClearError(): Promise<ServiceResult>

  // Event listeners
  onWeightChange(callback: (data: ScaleWeightData) => void): void
  onStatusChange(callback: (status: ScaleStatus) => void): void
  removeAllListeners(): void
}

export interface StoreSettings {
  store_name: string
  store_address: string
  store_phone: string
  receipt_header: string
  receipt_footer: string
  currency: string
  tax_rate: number
}

export interface BackupInfo {
  filename: string
  filepath: string
  size: number
  created_at: string
}

export interface SettingsApi {
  getAll(): Promise<
    ServiceResult<
      Array<{ id: number; key: string; value: string; description?: string; updated_at?: string }>
    >
  >
  getByKey(
    key: string
  ): Promise<
    ServiceResult<{
      id: number
      key: string
      value: string
      description?: string
      updated_at?: string
    }>
  >
  get(key: string, defaultValue?: string): Promise<string>
  set(key: string, value: string, description?: string): Promise<ServiceResult>
  getStoreSettings(): Promise<ServiceResult<StoreSettings>>
  setStoreSettings(settings: Partial<StoreSettings>): Promise<ServiceResult>
  delete(key: string): Promise<ServiceResult>
  initDefaults(): Promise<ServiceResult>
}

export interface BackupApi {
  create(): Promise<ServiceResult<BackupInfo>>
  list(): Promise<ServiceResult<BackupInfo[]>>
  restore(filename: string): Promise<ServiceResult>
  delete(filename: string): Promise<ServiceResult>
  getDir(): Promise<ServiceResult<{ path: string }>>
  download(filename: string): Promise<ServiceResult<{ filepath: string }>>
  export(exportPath: string): Promise<ServiceResult<BackupInfo>>
}


export interface ReceivePaymentResult {
  payment_id: number
  settled_amount: number
  remaining_customer_credit: number
  settled_invoices: Array<{
    invoice_id: number
    invoice_number: string
    settled_amount: number
    remaining: number
  }>
}
export interface ChecksApi {
  list(params?: CheckListParams): Promise<ServiceResult<CheckListResult>>
  getSummary(): Promise<ServiceResult<CheckSummary>>
  getById(id: number): Promise<ServiceResult<Check>>
  create(data: CreateCheckInput): Promise<ServiceResult<{ id: number }>>
  update(id: number, data: UpdateCheckInput): Promise<ServiceResult<Check>>
  delete(id: number): Promise<ServiceResult>
  clear(id: number, shiftId?: number): Promise<ServiceResult<Check>>
  markBounced(id: number, note?: string): Promise<ServiceResult<Check>>
  markPending(id: number): Promise<ServiceResult<Check>>
}

export interface TipsApi {
  create(data: CreateTipInput): Promise<ServiceResult<{ id: number }>>
  settle(
    data: SettleTipInput
  ): Promise<ServiceResult<{ paid_amount: number; remaining_amount: number }>>
  getOverview(shiftId?: number): Promise<ServiceResult<TipOverview>>
  getByShift(shiftId: number): Promise<ServiceResult<Tip[]>>
  getAll(): Promise<ServiceResult<Tip[]>>
}

export interface CreditApi {
  getCreditInvoices(customerId: number): Promise<ServiceResult<CreditInvoiceInfo[]>>
  getCustomerLedger(customerId: number): Promise<ServiceResult<CustomerLedgerEntry[]>>
  getCustomerBalance(customerId: number): Promise<ServiceResult<{ credit: number }>>
  receivePayment(input: CreditSettlementInput): Promise<ServiceResult<ReceivePaymentResult>>
  getSettlementsByShift(shiftId: number): Promise<
    ServiceResult<{
      total_amount: number
      count: number
      payments: Array<{
        payment_id: number
        customer_id: number
        customer_name: string
        amount: number
        method: string
        created_at: string
      }>
    }>
  >
  getDebtors(): Promise<
    ServiceResult<
      Array<
        Customer & {
          id: number
          outstanding_invoices: number
        }
      >
    >
  >
}

declare global {
  interface Window {
    api: Api
  }
}
export interface Api {
  products: ProductsApi
  categories: CategoriesApi
  customers: CustomersApi
  bankCards: BankCardsApi
  users: UsersApi
  shifts: ShiftsApi
  expenses: ExpensesApi
  activityLogs: ActivityLogsApi
  invoices: InvoicesApi
  payments: PaymentsApi
  inventoryMovements: InventoryMovementsApi
  reports: ReportsApi
  scale: ScaleApi
  settings: SettingsApi
  backup: BackupApi
  credit: CreditApi
  checks: ChecksApi
  tips: TipsApi
}
