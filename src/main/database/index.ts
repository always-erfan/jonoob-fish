import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'

import {
  UserModel,
  CategoryModel,
  ProductModel,
  CustomerModel,
  ShiftModel,
  InvoiceModel,
  InvoiceItemModel,
  PaymentModel,
  BankCardModel,
  InventoryMovementModel,
  ExpenseModel,
  ActivityLogModel,
  SettingModel,
  CustomerTransactionModel,
  InvoiceCreditPaymentModel,
  CheckModel,
  TipModel
} from './models'

const getDbPath = (): string => {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'mahy-jonoub.db')
}

let db: Database.Database | null = null

export const getDatabase = (): Database.Database => {
  if (!db) {
    db = new Database(getDbPath())
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
  }
  return db
}

export const models = {
  user: null as UserModel | null,
  category: null as CategoryModel | null,
  product: null as ProductModel | null,
  customer: null as CustomerModel | null,
  shift: null as ShiftModel | null,
  invoice: null as InvoiceModel | null,
  invoiceItem: null as InvoiceItemModel | null,
  payment: null as PaymentModel | null,
  bankCard: null as BankCardModel | null,
  inventoryMovement: null as InventoryMovementModel | null,
  expense: null as ExpenseModel | null,
  activityLog: null as ActivityLogModel | null,
  setting: null as SettingModel | null,
  customerTransaction: null as CustomerTransactionModel | null,
  invoiceCreditPayment: null as InvoiceCreditPaymentModel | null,
  check: null as CheckModel | null,
  tip: null as TipModel | null,
}

export const initDatabase = (): void => {
  const database = getDatabase()

  models.user = new UserModel(database)
  models.category = new CategoryModel(database)
  models.product = new ProductModel(database)
  models.customer = new CustomerModel(database)
  models.shift = new ShiftModel(database)
  models.invoice = new InvoiceModel(database)
  models.invoiceItem = new InvoiceItemModel(database)
  models.payment = new PaymentModel(database)
  models.bankCard = new BankCardModel(database)
  models.inventoryMovement = new InventoryMovementModel(database)
  models.expense = new ExpenseModel(database)
  models.activityLog = new ActivityLogModel(database)
  models.setting = new SettingModel(database)
  models.customerTransaction = new CustomerTransactionModel(database)
  models.invoiceCreditPayment = new InvoiceCreditPaymentModel(database)
  models.check = new CheckModel(database)
  models.tip = new TipModel(database)

  // Create tables in order (respecting foreign keys)
  models.user.createTable()
  models.category.createTable()
  models.product.createTable()
  models.customer.createTable()
  models.bankCard.createTable()
  models.shift.createTable()
  models.invoice.createTable()
  models.invoiceItem.createTable()
  models.payment.createTable()
  models.inventoryMovement.createTable()
  models.expense.createTable()
  models.activityLog.createTable()
  models.setting.createTable()
  models.customerTransaction.createTable()
  models.invoiceCreditPayment.createTable()
  models.check.createTable()
  models.tip.createTable()

  import('../services/setting.service').then(({ settingService }) => {
    settingService.initDefaults()
  })

  console.log('Database initialized successfully')
}


export const seedDefaultData = (): void => {
  // Create default admin user if not exists
  const existingUser = models.user!.findByUsername('admin')
  if (!existingUser) {
    models.user!.create({
      username: 'admin',
      password_hash: 'admin123', // TODO: Hash this properly
      full_name: 'مدیر سیستم',
      role: 'admin',
      active: 1,
    })
    console.log('Default admin user created')
  }

  // Create default categories if not exists
  const categories = models.category!.findAll()
  if (categories.length === 0) {
    models.category!.create({ name: 'ماهی', description: 'انواع ماهی تازه', active: 1 })
    models.category!.create({ name: 'مرغ', description: 'انواع مرغ', active: 1 })
    models.category!.create({ name: 'میگو', description: 'انواع میگو', active: 1 })
    console.log('Default categories created')
  }
}

export const closeDatabase = (): void => {
  if (db) {
    try {
      db.pragma('wal_checkpoint(TRUNCATE)')
    } catch {
      // Checkpoint is best-effort; closing the connection still flushes WAL
    }
    db.close()
    db = null
    console.log('Database connection closed')
  }
}

export const reopenDatabase = (): void => {
  closeDatabase()
  initDatabase()
}
