// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// ============================================
// کاربران و دسترسی‌ها
// ============================================

model User {
  id           Int      @id @default(autoincrement())
  username     String   @unique
  passwordHash String
  fullName     String
  role         Role     @default(CASHIER)
  active       Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  shifts       Shift[]
  invoices     Invoice[]
  activities   ActivityLog[]
}

enum Role {
  ADMIN
  MANAGER
  CASHIER
  WAREHOUSE
}

// ============================================
// محصولات و دسته‌بندی
// ============================================

model Category {
  id          Int       @id @default(autoincrement())
  name        String    @unique
  description String?
  active      Boolean   @default(true)
  createdAt   DateTime  @default(now())
  
  products    Product[]
}

model Product {
  id             Int      @id @default(autoincrement())
  name           String
  barcode        String?  @unique
  sku            String   @unique
  categoryId     Int
  category       Category @relation(fields: [categoryId], references: [id])
  
  unit           Unit     @default(KILOGRAM)
  purchasePrice  Float
  salePrice      Float
  currentStock   Float    @default(0)
  minStock       Float    @default(0)
  
  description    String?
  active         Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  // تاریخچه قیمت‌ها (برای حفظ فاکتورهای قدیمی)
  priceHistory   PriceHistory[]
  
  // آیتم‌های فاکتور
  invoiceItems   InvoiceItem[]
  
  // موجودی
  inventoryMovements InventoryMovement[]
}

enum Unit {
  KILOGRAM    // کیلوگرم
  GRAM        // گرم
  PIECE       // عدد
  PACKAGE     // بسته
}

model PriceHistory {
  id        Int      @id @default(autoincrement())
  productId Int
  product   Product  @relation(fields: [productId], references: [id])
  
  oldPrice  Float
  newPrice  Float
  changedBy Int
  user      User     @relation(fields: [changedBy], references: [id])
  
  createdAt DateTime @default(now())
}

// ============================================
// مشتریان
// ============================================

model Customer {
  id          Int       @id @default(autoincrement())
  name        String
  phone       String?
  address     String?
  notes       String?
  
  credit      Float     @default(0)  // مانده بدهی
  active      Boolean   @default(true)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  invoices    Invoice[]
  payments    Payment[]
}

// ============================================
// شیفت‌ها
// ============================================

model Shift {
  id           Int        @id @default(autoincrement())
  userId       Int
  user         User       @relation(fields: [userId], references: [id])
  
  type         ShiftType  @default(MORNING)
  startTime    DateTime   @default(now())
  endTime      DateTime?
  
  openingCash  Float      @default(0)  // موجودی اولیه صندوق
  closingCash  Float?     // موجودی نهایی شمارش شده
  expectedCash Float?     // موجودی مورد انتظار
  
  status       ShiftStatus @default(OPEN)
  
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  
  invoices     Invoice[]
  expenses     Expense[]
  activities   ActivityLog[]
}

enum ShiftType {
  MORNING
  EVENING
}

enum ShiftStatus {
  OPEN
  CLOSED
}

// ============================================
// فاکتورها و فروش
// ============================================

model Invoice {
  id              Int            @id @default(autoincrement())
  invoiceNumber   String         @unique  // شماره فاکتور (مثلاً: INV-2026-000001)
  
  shiftId         Int
  shift           Shift          @relation(fields: [shiftId], references: [id])
  
  userId          Int
  user            User           @relation(fields: [userId], references: [id])
  
  customerId      Int?
  customer        Customer?      @relation(fields: [customerId], references: [id])
  
  subtotal        Float          @default(0)  // جمع کل قبل از تخفیف
  discount        Float          @default(0)  // تخفیف
  total           Float          @default(0)  // مبلغ نهایی
  
  status          InvoiceStatus  @default(DRAFT)
  
  notes           String?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  
  items           InvoiceItem[]
  payments        Payment[]
}

enum InvoiceStatus {
  DRAFT     // در حال ثبت
  COMPLETED // نهایی شده
  VOIDED    // ابطال شده
}

model InvoiceItem {
  id          Int      @id @default(autoincrement())
  invoiceId   Int
  invoice     Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  
  productId   Int
  product     Product  @relation(fields: [productId], references: [id])
  
  // در زمان فروش، قیمت و نام محصول رو snapshot می‌کنیم
  productName String
  quantity    Float    @default(1)  // تعداد یا وزن
  unitPrice   Float    // قیمت واحد در زمان فروش
  discount    Float    @default(0)
  total       Float    // مبلغ نهایی این ردیف
  
  createdAt   DateTime @default(now())
}

// ============================================
// پرداخت‌ها
// ============================================

model Payment {
  id              Int            @id @default(autoincrement())
  invoiceId       Int
  invoice         Invoice        @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  
  customerId      Int?
  customer        Customer?      @relation(fields: [customerId], references: [id])
  
  amount          Float
  method          PaymentMethod
  
  // اطلاعات کارت بانکی
  bankCardId      Int?
  bankCard        BankCard?      @relation(fields: [bankCardId], references: [id])
  
  // اطلاعات کارتخوان
  traceNumber     String?        // شماره پیگیری کارتخوان
  cardNumberMasked String?       // شماره کارت (مثلاً: ****1234)
  
  // برای نسیه
  isCredit        Boolean        @default(false)
  
  notes           String?
  createdAt       DateTime       @default(now())
}

enum PaymentMethod {
  CASH           // نقدی
  CARD           // کارتخوان
  CREDIT         // نسیه
  TRANSFER       // انتقال وجه
  MIXED          // ترکیبی
}

model BankCard {
  id          Int       @id @default(autoincrement())
  bankName    String    // نام بانک
  cardNumber  String    // شماره کارت (یا شناسه)
  holderName  String?   // نام دارنده
  active      Boolean   @default(true)
  createdAt   DateTime  @default(now())
  
  payments    Payment[]
}

// ============================================
// موجودی و انبار
// ============================================

model InventoryMovement {
  id          Int               @id @default(autoincrement())
  productId   Int
  product     Product           @relation(fields: [productId], references: [id])
  
  type        MovementType
  quantity    Float             // مثبت = ورود، منفی = خروج
  reason      String?           // دلیل تغییر
  
  userId      Int?
  createdAt   DateTime          @default(now())
}

enum MovementType {
  PURCHASE    // خرید از تأمین‌کننده
  SALE        // فروش (اتوماتیک)
  RETURN      // مرجوعی
  WASTE       // ضایعات
  ADJUSTMENT  // اصلاح دستی
}

// ============================================
// هزینه‌ها
// ============================================

model Expense {
  id          Int       @id @default(autoincrement())
  shiftId     Int
  shift       Shift     @relation(fields: [shiftId], references: [id])
  
  amount      Float
  category    String?   // دسته‌بندی هزینه
  description String
  
  userId      Int?
  createdAt   DateTime  @default(now())
}

// ============================================
// لاگ فعالیت‌ها
// ============================================

model ActivityLog {
  id          Int       @id @default(autoincrement())
  userId      Int
  user        User      @relation(fields: [userId], references: [id])
  
  shiftId     Int?
  shift       Shift?    @relation(fields: [shiftId], references: [id])
  
  action      String    // نوع عملیات (مثلاً: VOID_INVOICE, ADJUST_STOCK)
  entityType  String?   // نوع موجودیت (مثلاً: Invoice, Product)
  entityId    Int?      // شناسه موجودیت
  details     String?   // جزئیات (JSON)
  
  createdAt   DateTime  @default(now())
}

// ============================================
// تنظیمات
// ============================================

model Setting {
  id          Int      @id @default(autoincrement())
  key         String   @unique
  value       String
  description String?
  updatedAt   DateTime @updatedAt
}