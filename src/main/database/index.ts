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
  SettingModel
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
  setting: null as SettingModel | null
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

    import('../services/setting.service').then(({ settingService }) => {
    settingService.initDefaults()
  })
  
  console.log('Database initialized successfully')
}

export const closeDatabase = (): void => {
  if (db) {
    db.close()
    db = null
    console.log('Database connection closed')
  }
}