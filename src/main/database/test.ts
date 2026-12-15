import Database from 'better-sqlite3'
import path from 'path'
import os from 'os'
import fs from 'fs'
import { UserModel } from './models/UserModel'
import { CategoryModel } from './models/CategoryModel'
import { ProductModel } from './models/ProductModel'
import { CustomerModel } from './models/CustomerModel'
import { ShiftModel } from './models/ShiftModel'
import { InvoiceModel } from './models/InvoiceModel'
import { InvoiceItemModel } from './models/InvoiceItemModel'
import { PaymentModel } from './models/PaymentModel'
import { BankCardModel } from './models/BankCardModel'
import { InventoryMovementModel } from './models/InventoryMovementModel'
import { ExpenseModel } from './models/ExpenseModel'
import { ActivityLogModel } from './models/ActivityLogModel'

// ============================================
// Setup
// ============================================

const testDbPath = path.join(os.tmpdir(), 'mahy-jonoub-test.db')
console.log(`Test database path: ${testDbPath}`)

const db = new Database(testDbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// ============================================
// Initialize Models
// ============================================

const user = new UserModel(db)
const category = new CategoryModel(db)
const product = new ProductModel(db)
const customer = new CustomerModel(db)
const shift = new ShiftModel(db)
const invoice = new InvoiceModel(db)
const invoiceItem = new InvoiceItemModel(db)
const payment = new PaymentModel(db)
const bankCard = new BankCardModel(db)
const inventoryMovement = new InventoryMovementModel(db)
const expense = new ExpenseModel(db)
const activityLog = new ActivityLogModel(db)

// ============================================
// Test Functions
// ============================================

let passCount = 0
let failCount = 0

const assert = (condition: boolean, message: string): void => {
  if (condition) {
    passCount++
    console.log(`  ✅ ${message}`)
  } else {
    failCount++
    console.error(`  ❌ ${message}`)
  }
}

const section = (title: string): void => {
  console.log(`\n${'='.repeat(50)}`)
  console.log(`  ${title}`)
  console.log(`${'='.repeat(50)}`)
}

// ============================================
// Run Tests
// ============================================

try {
  // ----------------------------------------
  section('1. Create Tables')
  // ----------------------------------------

  user.createTable()
  category.createTable()
  product.createTable()
  customer.createTable()
  bankCard.createTable()
  shift.createTable()
  invoice.createTable()
  invoiceItem.createTable()
  payment.createTable()
  inventoryMovement.createTable()
  expense.createTable()
  activityLog.createTable()

  console.log('  ✅ All tables created successfully')

  // ----------------------------------------
  section('2. User Tests')
  // ----------------------------------------

  const userId1 = user.create({
    username: 'admin',
    password_hash: 'hashed_password_123',
    full_name: 'مدیر سیستم',
    role: 'admin',
    active: 1
  })
  assert(userId1 > 0, 'Create admin user')

  const userId2 = user.create({
    username: 'cashier1',
    password_hash: 'hashed_password_456',
    full_name: 'صندوقدار یک',
    role: 'cashier',
    active: 1
  })
  assert(userId2 > 0, 'Create cashier user')

  const foundUser = user.findByUsername('admin')
  assert(foundUser !== undefined, 'Find user by username')
  assert(foundUser?.full_name === 'مدیر سیستم', 'User full_name matches')

  const allUsers = user.findAllActive()
  assert(allUsers.length === 2, 'Find all active users (count = 2)')

  user.updateById(userId2, { full_name: 'صندوقدار ارشد' })
  const updatedUser = user.findById(userId2)
  assert(updatedUser?.full_name === 'صندوقدار ارشد', 'Update user name')

  // ----------------------------------------
  section('3. Category Tests')
  // ----------------------------------------

  const catId1 = category.create({
    name: 'ماهی',
    description: 'انواع ماهی تازه',
    active: 1
  })
  assert(catId1 > 0, 'Create fish category')

  const catId2 = category.create({
    name: 'مرغ',
    description: 'انواع مرغ',
    active: 1
  })
  assert(catId2 > 0, 'Create chicken category')

  const catId3 = category.create({
    name: 'میگو',
    description: 'انواع میگو',
    active: 1
  })
  assert(catId3 > 0, 'Create shrimp category')

  const allCategories = category.findAllActive()
  assert(allCategories.length === 3, 'Find all categories (count = 3)')

  // ----------------------------------------
  section('4. Product Tests')
  // ----------------------------------------

  const prodId1 = product.create({
    name: 'ماهی شیر',
    barcode: '001',
    sku: 'FISH-001',
    category_id: catId1,
    unit: 'kg',
    purchase_price: 600000,
    sale_price: 850000,
    current_stock: 50,
    min_stock: 5,
    description: 'ماهی شیر تازه',
    active: 1
  })
  assert(prodId1 > 0, 'Create fish product')

  const prodId2 = product.create({
    name: 'مرغ کامل',
    barcode: '002',
    sku: 'CHICKEN-001',
    category_id: catId2,
    unit: 'kg',
    purchase_price: 150000,
    sale_price: 220000,
    current_stock: 100,
    min_stock: 10,
    description: 'مرغ کامل تازه',
    active: 1
  })
  assert(prodId2 > 0, 'Create chicken product')

  const prodId3 = product.create({
    name: 'میگو جیرفت',
    barcode: '003',
    sku: 'SHRIMP-001',
    category_id: catId3,
    unit: 'kg',
    purchase_price: 400000,
    sale_price: 550000,
    current_stock: 30,
    min_stock: 3,
    description: 'میگو جیرفت',
    active: 1
  })
  assert(prodId3 > 0, 'Create shrimp product')

  const allProducts = product.findAllActive()
  assert(allProducts.length === 3, 'Find all products (count = 3)')

  const fishProducts = product.findByCategory(catId1)
  assert(fishProducts.length === 1, 'Find products by category (fish = 1)')

  const searchResult = product.search('شیر')
  assert(searchResult.length === 1, 'Search products by name')

  const foundByBarcode = product.findByBarcode('001')
  assert(foundByBarcode?.name === 'ماهی شیر', 'Find product by barcode')

  // Stock tests
  const stockBefore = product.getStock(prodId1)
  assert(stockBefore === 50, 'Initial stock = 50')

  product.reduceStock(prodId1, 2.5)
  const stockAfter = product.getStock(prodId1)
  assert(stockAfter === 47.5, 'Stock after reducing 2.5kg = 47.5')

  const reduceFailed = product.reduceStock(prodId1, 100)
  assert(reduceFailed === false, 'Cannot reduce more than available stock')

  // Low stock test
  product.setStock(prodId3, 2)
  const lowStock = product.findLowStock()
  assert(lowStock.length === 1, 'Find low stock products (count = 1)')
  product.setStock(prodId3, 30) // Reset

  // ----------------------------------------
  section('5. Customer Tests')
  // ----------------------------------------

  const custId1 = customer.create({
    name: 'علی محمدی',
    phone: '09121234567',
    address: 'تهران، خیابان ولیعصر',
    notes: 'مشتری قدیمی',
    credit: 0,
    active: 1
  })
  assert(custId1 > 0, 'Create customer')

  const custId2 = customer.create({
    name: 'رضا کریمی',
    phone: '09359876543',
    address: null,
    notes: null,
    credit: 0,
    active: 1
  })
  assert(custId2 > 0, 'Create second customer')

  const foundCustomer = customer.findByPhone('09121234567')
  assert(foundCustomer?.name === 'علی محمدی', 'Find customer by phone')

  // Credit tests
  customer.updateCredit(custId1, 500000)
  let cust = customer.findById(custId1)
  assert(cust?.credit === 500000, 'Add credit to customer')

  customer.updateCredit(custId1, -200000)
  cust = customer.findById(custId1)
  assert(cust?.credit === 300000, 'Partial payment reduces credit')

  customer.settleCredit(custId1)
  cust = customer.findById(custId1)
  assert(cust?.credit === 0, 'Settle credit to zero')

  // ----------------------------------------
  section('6. Bank Card Tests')
  // ----------------------------------------

  const cardId1 = bankCard.create({
    bank_name: 'ملی',
    card_number: '6037991234567890',
    holder_name: 'ماهی جنوب',
    active: 1
  })
  assert(cardId1 > 0, 'Create bank card 1')

  const cardId2 = bankCard.create({
    bank_name: 'ملت',
    card_number: '6104331234567891',
    holder_name: 'ماهی جنوب',
    active: 1
  })
  assert(cardId2 > 0, 'Create bank card 2')

  const allCards = bankCard.findAllActive()
  assert(allCards.length === 2, 'Find all bank cards (count = 2)')

  // ----------------------------------------
  section('7. Shift Tests')
  // ----------------------------------------

  const shiftId1 = shift.openShift({
    user_id: userId2,
    type: 'morning',
    opening_cash: 500000
  })
  assert(shiftId1 > 0, 'Open morning shift')

  const openShift = shift.findOpenShift()
  assert(openShift !== undefined, 'Find open shift')
  assert(openShift?.user_id === userId2, 'Shift belongs to correct user')
  assert(openShift?.opening_cash === 500000, 'Shift opening cash = 500000')

  // ----------------------------------------
  section('8. Invoice Tests')
  // ----------------------------------------

  const { id: invId1, invoice_number: invNum1 } = invoice.create({
    shift_id: shiftId1,
    user_id: userId2,
    customer_id: custId1,
    notes: 'فروش تستی'
  })
  assert(invId1 > 0, 'Create invoice')
  assert(invNum1.includes('INV-'), 'Invoice number generated')
  console.log(`  📄 Invoice number: ${invNum1}`)

  // Add items to invoice
  const itemId1 = invoiceItem.create({
    invoice_id: invId1,
    product_id: prodId1,
    product_name: 'ماهی شیر',
    quantity: 1.25,
    unit_price: 850000,
    discount: 0,
    total: 1062500
  })
  assert(itemId1 > 0, 'Add fish to invoice')

  const itemId2 = invoiceItem.create({
    invoice_id: invId1,
    product_id: prodId2,
    product_name: 'مرغ کامل',
    quantity: 2.0,
    unit_price: 220000,
    discount: 0,
    total: 440000
  })
  assert(itemId2 > 0, 'Add chicken to invoice')

  // Check invoice items
  const items = invoiceItem.findByInvoice(invId1)
  assert(items.length === 2, 'Invoice has 2 items')

  const invoiceTotal = invoiceItem.getInvoiceTotal(invId1)
  assert(invoiceTotal === 1502500, 'Invoice items total = 1,502,500')

  // Complete invoice
  invoice.complete(invId1, {
    subtotal: 1502500,
    discount: 50000,
    total: 1452500
  })

  const completedInvoice = invoice.findById(invId1)
  assert(completedInvoice?.status === 'completed', 'Invoice completed')
  assert(completedInvoice?.total === 1452500, 'Invoice total = 1,452,500')

  // Reduce stock
  product.reduceStock(prodId1, 1.25)
  product.reduceStock(prodId2, 2.0)

  // Record inventory movements
  inventoryMovement.create({
    product_id: prodId1,
    type: 'sale',
    quantity: -1.25,
    reason: 'Sale',
    user_id: userId2
  })
  inventoryMovement.create({
    product_id: prodId2,
    type: 'sale',
    quantity: -2.0,
    reason: 'Sale',
    user_id: userId2
  })

  // ----------------------------------------
  section('9. Payment Tests')
  // ----------------------------------------

  const payId1 = payment.create({
    invoice_id: invId1,
    customer_id: custId1,
    amount: 1000000,
    method: 'card',
    bank_card_id: cardId1,
    trace_number: 'TRX-123456',
    card_number_masked: '****1234',
    is_credit: 0,
    payment_purpose: 'new_invoice',
    notes: null
  })
  assert(payId1 > 0, 'Create card payment')

  const payId2 = payment.create({
    invoice_id: invId1,
    customer_id: custId1,
    amount: 452500,
    method: 'cash',
    bank_card_id: null,
    trace_number: null,
    card_number_masked: null,
    is_credit: 0,
    payment_purpose: 'new_invoice',
    notes: null
  })
  assert(payId2 > 0, 'Create cash payment')

  const invoicePayments = payment.findByInvoice(invId1)
  assert(invoicePayments.length === 2, 'Invoice has 2 payments')

  const totalPaid = invoicePayments.reduce((sum, p) => sum + p.amount, 0)
  assert(totalPaid === 1452500, 'Total payments = 1,452,500')

  // ----------------------------------------
  section('10. Expense Tests')
  // ----------------------------------------

  const expId1 = expense.create({
    shift_id: shiftId1,
    amount: 50000,
    category: 'purchase',
    description: 'خرید یخ',
    user_id: userId2
  })
  assert(expId1 > 0, 'Create expense')

  const expId2 = expense.create({
    shift_id: shiftId1,
    amount: 30000,
    category: 'transport',
    description: 'کرایه حمل',
    user_id: userId2
  })
  assert(expId2 > 0, 'Create second expense')

  const shiftExpenses = expense.findByShift(shiftId1)
  assert(shiftExpenses.length === 2, 'Shift has 2 expenses')

  const totalExpenses = expense.getTotalByShift(shiftId1)
  assert(totalExpenses === 80000, 'Total shift expenses = 80,000')

  // ----------------------------------------
  section('11. Activity Log Tests')
  // ----------------------------------------

  activityLog.create({
    user_id: userId2,
    shift_id: shiftId1,
    action: 'CREATE_INVOICE',
    entity_type: 'invoice',
    entity_id: invId1,
    details: 'Invoice created'
  })

  activityLog.create({
    user_id: userId2,
    shift_id: shiftId1,
    action: 'COMPLETE_INVOICE',
    entity_type: 'invoice',
    entity_id: invId1,
    details: 'Invoice completed'
  })

  const logs = activityLog.findByShift(shiftId1)
  assert(logs.length === 2, 'Shift has 2 activity logs')

  // ----------------------------------------
  section('12. Shift Close Tests')
  // ----------------------------------------

  const shiftTotals = invoice.getShiftTotals(shiftId1)
  assert(shiftTotals.total_invoices === 1, 'Shift has 1 completed invoice')
  assert(shiftTotals.total_sales === 1452500, 'Shift total sales = 1,452,500')

  shift.closeShift(shiftId1, {
    closing_cash: 420000,
    expected_cash: 452500
  })

  const closedShift = shift.findById(shiftId1)
  assert(closedShift?.status === 'closed', 'Shift is closed')
  assert(closedShift?.closing_cash === 420000, 'Closing cash = 420,000')
  assert(closedShift?.expected_cash === 452500, 'Expected cash = 452,500')

  const difference = (closedShift?.expected_cash ?? 0) - (closedShift?.closing_cash ?? 0)
  assert(difference === 32500, 'Cash difference = 32,500 (shortage)')

  // ----------------------------------------
  section('13. Second Invoice (Void Test)')
  // ----------------------------------------

  const { id: invId2 } = invoice.create({
    shift_id: shiftId1,
    user_id: userId2,
    //  @ts-expect-error siktir
    customer_id: null,
    //  @ts-expect-error siktir
    notes: null
  })

  invoiceItem.create({
    invoice_id: invId2,
    product_id: prodId3,
    product_name: 'میگو جیرفت',
    quantity: 1.0,
    unit_price: 550000,
    discount: 0,
    total: 550000
  })

  invoice.void(invId2, 'Customer changed mind')

  const voidedInvoice = invoice.findById(invId2)
  assert(voidedInvoice?.status === 'voided', 'Invoice voided')

  // ----------------------------------------
  section('14. Query Tests')
  // ----------------------------------------

  const paymentsByCard = payment.findByBankCard(cardId1)
  assert(paymentsByCard.length === 1, 'Found 1 payment for bank card 1')

  const cardTotal = payment.getTotalByBankCard(cardId1)
  assert(cardTotal === 1000000, 'Bank card 1 total = 1,000,000')

  const cashTotal = payment.getTotalByMethod('cash')
  assert(cashTotal === 452500, 'Total cash payments = 452,500')

  const movements = inventoryMovement.findByProduct(prodId1)
  assert(movements.length === 1, 'Product 1 has 1 inventory movement')

  const movementSummary = inventoryMovement.getProductMovementsSummary(prodId1)
  assert(movementSummary.total_out === 1.25, 'Product 1 total out = 1.25')
} catch (error) {
  console.error('\n❌ Test failed with error:', error)
  failCount++
} finally {
  // ============================================
  // Results
  // ============================================

  console.log(`\n${'='.repeat(50)}`)
  console.log(`  TEST RESULTS`)
  console.log(`${'='.repeat(50)}`)
  console.log(`  ✅ Passed: ${passCount}`)
  console.log(`  ❌ Failed: ${failCount}`)
  console.log(`  📊 Total:  ${passCount + failCount}`)
  console.log(`${'='.repeat(50)}`)

  if (failCount === 0) {
    console.log('\n🎉 All tests passed!')
  } else {
    console.log('\n⚠️  Some tests failed. Please check the output above.')
  }

  // Cleanup
  db.close()

  // Delete test database file
  try {
    fs.unlinkSync(testDbPath)
    fs.unlinkSync(testDbPath + '-wal')
    fs.unlinkSync(testDbPath + '-shm')
    console.log('\n🗑️  Test database cleaned up')
  } catch {
    // Files might not exist, ignore
  }

  process.exit(failCount > 0 ? 1 : 0)
}
