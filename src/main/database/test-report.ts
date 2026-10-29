// import Database from 'better-sqlite3'
// import path from 'path'
// import os from 'os'
// import { UserModel } from './models/UserModel'
// import { CategoryModel } from './models/CategoryModel'
// import { ProductModel } from './models/ProductModel'
// import { CustomerModel } from './models/CustomerModel'
// import { ShiftModel } from './models/ShiftModel'
// import { InvoiceModel } from './models/InvoiceModel'
// import { InvoiceItemModel } from './models/InvoiceItemModel'
// import { PaymentModel } from './models/PaymentModel'
// import { BankCardModel } from './models/BankCardModel'
// import { InventoryMovementModel } from './models/InventoryMovementModel'
// import { ExpenseModel } from './models/ExpenseModel'
// import { ActivityLogModel } from './models/ActivityLogModel'
// import fs from "fs"
// // Setup
// const testDbPath = path.join(os.tmpdir(), 'mahy-jonoub-report-test.db')
// console.log(`Test database path: ${testDbPath}`)

// const db = new Database(testDbPath)
// db.pragma('journal_mode = WAL')
// db.pragma('foreign_keys = ON')

// // Initialize models
// const user = new UserModel(db)
// const category = new CategoryModel(db)
// const product = new ProductModel(db)
// const customer = new CustomerModel(db)
// const shift = new ShiftModel(db)
// const invoice = new InvoiceModel(db)
// const invoiceItem = new InvoiceItemModel(db)
// const payment = new PaymentModel(db)
// const bankCard = new BankCardModel(db)
// const inventoryMovement = new InventoryMovementModel(db)
// const expense = new ExpenseModel(db)
// const activityLog = new ActivityLogModel(db)

// // Create tables
// user.createTable()
// category.createTable()
// product.createTable()
// customer.createTable()
// bankCard.createTable()
// shift.createTable()
// invoice.createTable()
// invoiceItem.createTable()
// payment.createTable()
// inventoryMovement.createTable()
// expense.createTable()
// activityLog.createTable()

// // ============================================
// // Setup Test Data
// // ============================================

// // Create user
// const userId = user.create({
//   username: 'cashier1',
//   password_hash: 'hash',
//   full_name: 'صندوقدار تست',
//   role: 'cashier',
//   active: 1
// })

// // Create category
// const catId = category.create({
//   name: 'ماهی',
//   description: 'انواع ماهی',
//   active: 1
// })

// // Create products
// const prodId1 = product.create({
//   name: 'ماهی شیر',
//   barcode: '001',
//   sku: 'FISH-001',
//   category_id: catId,
//   unit: 'kg',
//   purchase_price: 600000,
//   sale_price: 850000,
//   current_stock: 50,
//   min_stock: 5,
//   description: 'ماهی شیر',
//   active: 1
// })

// const prodId2 = product.create({
//   name: 'مرغ کامل',
//   barcode: '002',
//   sku: 'CHICKEN-001',
//   category_id: catId,
//   unit: 'kg',
//   purchase_price: 150000,
//   sale_price: 220000,
//   current_stock: 100,
//   min_stock: 10,
//   description: 'مرغ',
//   active: 1
// })

// // Create bank cards
// const cardId1 = bankCard.create({
//   bank_name: 'ملی',
//   card_number: '6037991234567890',
//   holder_name: 'ماهی جنوب',
//   active: 1
// })

// const cardId2 = bankCard.create({
//   bank_name: 'ملت',
//   card_number: '6104331234567891',
//   holder_name: 'ماهی جنوب',
//   active: 1
// })

// // Create customer
// const custId = customer.create({
//   name: 'علی محمدی',
//   phone: '09121234567',
//   address: null,
//   notes: null,
//   credit: 0,
//   active: 1
// })

// // Open shift
// const shiftId = shift.openShift({
//   user_id: userId,
//   type: 'morning',
//   opening_cash: 500000
// })

// console.log('✅ Shift opened')

// // ============================================
// // Create Invoices
// // ============================================

// // Invoice 1: Cash + Card
// const inv1 = invoice.create({
//   shift_id: shiftId,
//   user_id: userId,
//   customer_id: custId,
//   notes: 'Invoice 1'
// })

// invoiceItem.create({
//   invoice_id: inv1.id,
//   product_id: prodId1,
//   product_name: 'ماهی شیر',
//   quantity: 1.5,
//   unit_price: 850000,
//   discount: 0,
//   total: 1275000
// })

// invoice.complete(inv1.id, {
//   subtotal: 1275000,
//   discount: 25000,
//   total: 1250000
// })

// payment.create({
//   invoice_id: inv1.id,
//   customer_id: custId,
//   amount: 500000,
//   method: 'cash',
//   bank_card_id: null,
//   trace_number: null,
//   card_number_masked: null,
//   is_credit: 0,
//   notes: null
// })

// payment.create({
//   invoice_id: inv1.id,
//   customer_id: custId,
//   amount: 750000,
//   method: 'card',
//   bank_card_id: cardId1,
//   trace_number: 'TRX-001',
//   card_number_masked: '****1234',
//   is_credit: 0,
//   notes: null
// })

// console.log('✅ Invoice 1 completed (Cash + Card)')

// // Invoice 2: Full Card
// const inv2 = invoice.create({
//   shift_id: shiftId,
//   user_id: userId,
//   customer_id: null,
//   notes: 'Invoice 2'
// })

// invoiceItem.create({
//   invoice_id: inv2.id,
//   product_id: prodId2,
//   product_name: 'مرغ کامل',
//   quantity: 3.0,
//   unit_price: 220000,
//   discount: 0,
//   total: 660000
// })

// invoice.complete(inv2.id, {
//   subtotal: 660000,
//   discount: 0,
//   total: 660000
// })

// payment.create({
//   invoice_id: inv2.id,
//   customer_id: null,
//   amount: 660000,
//   method: 'card',
//   bank_card_id: cardId2,
//   trace_number: 'TRX-002',
//   card_number_masked: '****5678',
//   is_credit: 0,
//   notes: null
// })

// console.log('✅ Invoice 2 completed (Full Card)')

// // Invoice 3: Credit (Nasiyeh)
// const inv3 = invoice.create({
//   shift_id: shiftId,
//   user_id: userId,
//   customer_id: custId,
//   notes: 'Invoice 3 - Credit'
// })

// invoiceItem.create({
//   invoice_id: inv3.id,
//   product_id: prodId1,
//   product_name: 'ماهی شیر',
//   quantity: 0.5,
//   unit_price: 850000,
//   discount: 0,
//   total: 425000
// })

// invoice.complete(inv3.id, {
//   subtotal: 425000,
//   discount: 0,
//   total: 425000
// })

// payment.create({
//   invoice_id: inv3.id,
//   customer_id: custId,
//   amount: 425000,
//   method: 'credit',
//   bank_card_id: null,
//   trace_number: null,
//   card_number_masked: null,
//   is_credit: 1,
//   notes: 'Nasiyeh'
// })

// customer.updateCredit(custId, 425000)

// console.log('✅ Invoice 3 completed (Credit)')

// // Invoice 4: Voided
// const inv4 = invoice.create({
//   shift_id: shiftId,
//   user_id: userId,
//   customer_id: null,
//   notes: 'Invoice 4 - Voided'
// })

// invoiceItem.create({
//   invoice_id: inv4.id,
//   product_id: prodId2,
//   product_name: 'مرغ کامل',
//   quantity: 1.0,
//   unit_price: 220000,
//   discount: 0,
//   total: 220000
// })

// invoice.void(inv4.id, 'Customer changed mind')

// console.log('✅ Invoice 4 voided')

// // Add expenses
// expense.create({
//   shift_id: shiftId,
//   amount: 50000,
//   category: 'purchase',
//   description: 'خرید یخ',
//   user_id: userId
// })

// expense.create({
//   shift_id: shiftId,
//   amount: 30000,
//   category: 'transport',
//   description: 'کرایه حمل',
//   user_id: userId
// })

// console.log('✅ Expenses added')

// // Close shift
// shift.closeShift(shiftId, {
//   closing_cash: 470000,
//   expected_cash: 450000
// })

// console.log('✅ Shift closed')

// // ============================================
// // Generate Report
// // ============================================

// console.log('\n' + '='.repeat(60))
// console.log('  SHIFT REPORT')
// console.log('='.repeat(60))

// const completedInvoices = invoice.findCompletedByShift(shiftId)
// const voidedInvoices = invoice.findVoidedByShift(shiftId)

// console.log(`\n📊 Sales Summary:`)
// console.log(`   Total Invoices: ${completedInvoices.length}`)
// console.log(`   Total Voided: ${voidedInvoices.length}`)

// let totalSubtotal = 0
// let totalDiscount = 0
// let totalNetSales = 0

// for (const inv of completedInvoices) {
//   totalSubtotal += inv.subtotal
//   totalDiscount += inv.discount
//   totalNetSales += inv.total
// }

// console.log(`Subtotal: ${totalSubtotal.toLocaleString()}`)
// console.log(`Discount: ${totalDiscount.toLocaleString()}`)
// console.log(`Net Sales: ${totalNetSales.toLocaleString()}`)

// // Payment summary
// console.log(`\n💳 Payment Summary:`)

// const allPayments = []
// for (const inv of completedInvoices) {
//   const payments = payment.findByInvoice(inv.id!)
//   allPayments.push(...payments)
// }

// const cashPayments = allPayments.filter(p => p.method === 'cash')
// const cardPayments = allPayments.filter(p => p.method === 'card')
// const creditPayments = allPayments.filter(p => p.is_credit === 1)

// const cashTotal = cashPayments.reduce((sum, p) => sum + p.amount, 0)
// const cardTotal = cardPayments.reduce((sum, p) => sum + p.amount, 0)
// const creditTotal = creditPayments.reduce((sum, p) => sum + p.amount, 0)

// console.log(`   Cash: ${cashTotal.toLocaleString()} (${cashPayments.length} payments)`)
// console.log(`   Card: ${cardTotal.toLocaleString()} (${cardPayments.length} payments)`)
// console.log(`   Credit: ${creditTotal.toLocaleString()} (${creditPayments.length} payments)`)

// // Bank card summary
// console.log(`\n🏦 Bank Card Summary:`)

// const cards = bankCard.findAllActive()
// for (const card of cards) {
//   const cardPays = allPayments.filter(p => p.bank_card_id === card.id)
//   if (cardPays.length > 0) {
//     const cardTotal = cardPays.reduce((sum, p) => sum + p.amount, 0)
//     console.log(`   ${card.bank_name} (${card.card_number.slice(-4)}): ${cardTotal.toLocaleString()}`)
//   }
// }

// // Expenses
// console.log(`\n💰 Expenses:`)

// const expenses = expense.findByShift(shiftId)
// const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
// console.log(`   Total: ${totalExpenses.toLocaleString()} (${expenses.length} expenses)`)

// for (const exp of expenses) {
//   console.log(`   - ${exp.category}: ${exp.amount.toLocaleString()} (${exp.description})`)
// }

// // Cash reconciliation
// console.log(`\n🔍 Cash Reconciliation:`)

// const shiftData = shift.findById(shiftId)
// const expectedCash = shiftData!.opening_cash + cashTotal - totalExpenses
// const actualCash = shiftData!.closing_cash ?? 0
// const difference = actualCash - expectedCash

// console.log(`Opening Cash: ${shiftData!.opening_cash.toLocaleString()}`)
// console.log(`Cash Received: ${cashTotal.toLocaleString()}`)
// console.log(`Cash Expenses: ${totalExpenses.toLocaleString()}`)
// console.log(`Expected Cash: ${expectedCash.toLocaleString()}`)
// console.log(`Actual Cash: ${actualCash.toLocaleString()}`)
// console.log(`Difference: ${difference.toLocaleString()} ${difference < 0 ? '(Shortage)' : difference > 0 ? '(Surplus)' : '(Balanced)'}`)

// console.log('\n' + '='.repeat(60))

// // Cleanup
// db.close()

// try {
//   fs.unlinkSync(testDbPath)
//   fs.unlinkSync(testDbPath + '-wal')
//   fs.unlinkSync(testDbPath + '-shm')
// } catch {}

// console.log('\n🗑️  Test database cleaned up')
