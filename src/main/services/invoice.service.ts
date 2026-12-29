import { getDatabase, models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  Invoice,
  InvoiceDetail,
  InvoiceListParams,
  InvoiceListResult,
  InvoiceItem,
  CreateInvoiceInput,
  CompleteInvoiceInput,
  CreateInvoiceItemInput,
  CreatePaymentInput,
  UpdateInvoiceInput,
  Product,
  BankCard,
  Check,
  CheckoutTipInput
} from '../../shared/types'
import { creditService } from './credit.service'
import { validateCheckFields } from './check.validation'
import { tipService } from './tip.service'

export interface CompleteInvoiceData {
  invoice_id: number
  totals: CompleteInvoiceInput
  payments: CreatePaymentInput[]
  customer_credit_amount?: number
  tips?: CheckoutTipInput[]
}

export interface VoidInvoiceData {
  invoice_id: number
  reason?: string
}

export class InvoiceService {
  getAll(): ServiceResult<Invoice[]> {
    try {
      const data = models.invoice!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<Invoice> {
    try {
      const data = models.invoice!.findById(id)
      if (!data) {
        return { success: false, error: 'Invoice not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getPaginated(params: InvoiceListParams = {}): ServiceResult<InvoiceListResult> {
    try {
      const result = models.invoice!.findPaginated(params)
      return {
        success: true,
        data: {
          ...result,
          totalPages: Math.max(1, Math.ceil(result.total / result.pageSize))
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getDetails(id: number): ServiceResult<InvoiceDetail> {
    try {
      const invoice = models.invoice!.findById(id)
      if (!invoice) {
        return { success: false, error: 'Invoice not found' }
      }

      const customer = invoice.customer_id ? models.customer!.findById(invoice.customer_id) : null
      const user = models.user!.findById(invoice.user_id)
      const items = models.invoiceItem!.findByInvoice(id)
      const bankCards = models.bankCard!.findAll()
      const bankCardNames = new Map(bankCards.map((card) => [card.id!, card.bank_name]))
      const checksByPayment = new Map(
        models
          .check!.findByInvoice(id)
          .filter((check) => check.payment_id !== null && check.payment_id !== undefined)
          .map((check) => [check.payment_id!, check])
      )
      const payments = models.payment!.findByInvoice(id).map((payment) => ({
        ...payment,
        bank_card_name: payment.bank_card_id
          ? bankCardNames.get(payment.bank_card_id) ?? null
          : null,
        check: payment.id ? checksByPayment.get(payment.id) ?? null : null
      }))

      return {
        success: true,
        data: {
          invoice,
          customer_name: customer?.name ?? null,
          customer_phone: customer?.phone ?? null,
          user_name: user?.full_name ?? null,
          items,
          payments
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(data: UpdateInvoiceInput): ServiceResult<InvoiceDetail> {
    try {
      const existing = models.invoice!.findById(data.invoice_id)
      if (!existing) {
        return { success: false, error: 'Invoice not found' }
      }
      if (existing.status === 'voided') {
        return { success: false, error: 'فاکتور باطل‌شده قابل ویرایش نیست' }
      }
      if (!Array.isArray(data.items) || data.items.length === 0) {
        return { success: false, error: 'فاکتور باید حداقل یک قلم داشته باشد' }
      }

      const newCustomerId =
        data.customer_id !== undefined ? data.customer_id ?? null : existing.customer_id ?? null
      const newNotes = data.notes !== undefined ? data.notes : existing.notes ?? null
      const saleType = data.sale_type ?? existing.sale_type ?? 'normal'

      if (newCustomerId !== null && !models.customer!.findById(newCustomerId)) {
        return { success: false, error: 'Customer not found' }
      }

      const productCache = new Map<number, Product | undefined>()
      const getProduct = (productId: number) => {
        if (!productCache.has(productId)) {
          productCache.set(productId, models.product!.findById(productId))
        }
        return productCache.get(productId)!
      }

      const preparedItems: Array<{
        product_id: number
        product_name: string
        quantity: number
        unit_price: number
        discount: number
        total: number
      }> = []

      for (const item of data.items) {
        const product = getProduct(item.product_id)
        if (!product) {
          return { success: false, error: `Product not found: ${item.product_id}` }
        }

        const quantity = Number(item.quantity)
        const unitPrice = Number(item.unit_price)
        const discount = Number(item.discount ?? 0)

        if (!Number.isFinite(quantity) || quantity <= 0) {
          return { success: false, error: `تعداد نامعتبر برای ${product.name}` }
        }
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          return { success: false, error: `قیمت واحد نامعتبر برای ${product.name}` }
        }
        if (!Number.isFinite(discount) || discount < 0) {
          return { success: false, error: `تخفیف نامعتبر برای ${product.name}` }
        }

        const baseTotal = quantity * unitPrice
        if (discount > baseTotal + 0.001) {
          return { success: false, error: `تخفیف ${product.name} بیشتر از مبلغ قلم است` }
        }

        preparedItems.push({
          product_id: product.id!,
          product_name: product.name,
          quantity,
          unit_price: unitPrice,
          discount,
          total: Math.max(0, baseTotal - discount)
        })
      }

      const subtotal = preparedItems.reduce(
        (sum, item) => sum + item.quantity * item.unit_price,
        0
      )
      const discountTotal = preparedItems.reduce((sum, item) => sum + item.discount, 0)
      const total = preparedItems.reduce((sum, item) => sum + item.total, 0)

      if (existing.status === 'draft') {
        getDatabase().transaction(() => {
          models.invoiceItem!.deleteByInvoice(existing.id!)
          for (const item of preparedItems) {
            models.invoiceItem!.create({ invoice_id: existing.id!, ...item })
          }
          models.invoice!.updateById(existing.id!, {
            customer_id: newCustomerId,
            notes: newNotes,
            sale_type: saleType,
            subtotal,
            discount: discountTotal,
            total,
            paid_credit: 0,
            remaining_credit: 0
          })
          models.activityLog!.create({
            user_id: existing.user_id,
            shift_id: existing.shift_id,
            action: 'EDIT_INVOICE',
            entity_type: 'invoice',
            entity_id: existing.id!,
            details: `Invoice ${existing.invoice_number} updated. Total: ${total}, Discount: ${discountTotal}`
          })
        })()

        return this.getDetails(existing.id!)
      }

      const oldItems = models.invoiceItem!.findByInvoice(existing.id!)
      const oldPayments = models.payment!.findByInvoice(existing.id!)
      const oldChecks = models.check!.findByInvoice(existing.id!)
      const oldChecksByPaymentId = new Map(
        oldChecks
          .filter((check) => check.payment_id !== null && check.payment_id !== undefined)
          .map((check) => [check.payment_id!, check])
      )
      const isCreditPayment = (payment: { method?: string; is_credit?: number }): boolean =>
        payment.method === 'credit' || payment.is_credit === 1

      const oldCredit = oldPayments
        .filter(isCreditPayment)
        .reduce((sum, payment) => sum + payment.amount, 0)
      const oldAllocated = models.invoiceCreditPayment!
        .findByInvoice(existing.id!)
        .reduce((sum, allocation) => sum + allocation.amount, 0)
      const oldRemaining = Math.max(0, oldCredit - oldAllocated)

      const paymentInputs =
        data.payments ??
        oldPayments.map((payment) => {
          const oldCheck = payment.id ? oldChecksByPaymentId.get(payment.id) : undefined
          return {
            id: payment.id,
            amount: payment.amount,
            method: payment.method,
            bank_card_id: payment.bank_card_id ?? null,
            trace_number: payment.trace_number ?? null,
            card_number_masked: payment.card_number_masked ?? null,
            is_credit: payment.is_credit,
            notes: payment.notes ?? null,
            check: oldCheck
              ? {
                  check_number: oldCheck.check_number,
                  bank_name: oldCheck.bank_name ?? null,
                  registered_date: oldCheck.registered_date,
                  due_date: oldCheck.due_date,
                  notes: oldCheck.notes ?? null
                }
              : undefined
          }
        })

      const preparedPayments: Array<{
        amount: number
        method: CreatePaymentInput['method']
        bank_card_id: number | null
        trace_number: string | null
        card_number_masked: string | null
        is_credit: number
        notes: string | null
      }> = []

      const preparedChecks: Array<{
        paymentIndex: number
        customer_id: number
        check_number: string
        bank_name: string | null
        amount: number
        registered_date: string
        due_date: string
        notes: string | null
        oldCheck?: Check
      }> = []

      const validMethods = new Set(['cash', 'card', 'credit', 'transfer', 'mixed', 'check'])
      const bankCardCache = new Map<number, BankCard | undefined>()
      const getBankCard = (bankCardId: number) => {
        if (!bankCardCache.has(bankCardId)) {
          bankCardCache.set(bankCardId, models.bankCard!.findById(bankCardId))
        }
        return bankCardCache.get(bankCardId)
      }

      for (const payment of paymentInputs) {
        if (!validMethods.has(payment.method)) {
          return { success: false, error: 'روش پرداخت نامعتبر است' }
        }
        const amount = Number(payment.amount)
        if (!Number.isFinite(amount) || amount <= 0) {
          return { success: false, error: 'مبلغ پرداخت باید بیشتر از صفر باشد' }
        }

        const credit = isCreditPayment(payment)
        const bankCardId = payment.bank_card_id ?? null
        let card: BankCard | undefined
        if (bankCardId !== null) {
          card = getBankCard(bankCardId)
          if (!card) {
            return { success: false, error: 'Bank card not found' }
          }
        }

        let masked = payment.card_number_masked ?? null
        if (payment.method === 'card' && !masked && card) {
          masked = `****${card.card_number.slice(-4)}`
        }

        if (payment.method === 'check') {
          const oldCheck = payment.id ? oldChecksByPaymentId.get(payment.id) : undefined
          const checkInput =
            payment.check ??
            (oldCheck
              ? {
                  check_number: oldCheck.check_number,
                  bank_name: oldCheck.bank_name ?? null,
                  registered_date: oldCheck.registered_date,
                  due_date: oldCheck.due_date,
                  notes: oldCheck.notes ?? null
                }
              : undefined)

          const checkError = validateCheckFields({
            check_number: checkInput?.check_number,
            amount,
            registered_date: checkInput?.registered_date,
            due_date: checkInput?.due_date
          })
          if (checkError) {
            return { success: false, error: checkError }
          }
          if (newCustomerId === null) {
            return { success: false, error: 'برای ثبت چک باید مشتری انتخاب شود' }
          }
          preparedChecks.push({
            paymentIndex: preparedPayments.length,
            customer_id: newCustomerId,
            check_number: checkInput!.check_number.trim(),
            bank_name: checkInput!.bank_name?.trim() || null,
            amount,
            registered_date: checkInput!.registered_date,
            due_date: checkInput!.due_date,
            notes: checkInput!.notes?.trim() || null,
            oldCheck
          })
        }

        preparedPayments.push({
          amount,
          method: payment.method,
          bank_card_id: bankCardId,
          trace_number: payment.trace_number ?? null,
          card_number_masked: masked,
          is_credit: credit ? 1 : 0,
          notes: payment.notes ?? null
        })
      }

      for (const oldCheck of oldChecks.filter((check) => check.status === 'cleared')) {
        const prepared = preparedChecks.find((item) => item.oldCheck?.id === oldCheck.id)
        const normalizedBank = oldCheck.bank_name?.trim() || null
        const normalizedNotes = oldCheck.notes?.trim() || null
        if (
          !prepared ||
          prepared.customer_id !== oldCheck.customer_id ||
          prepared.amount !== oldCheck.amount ||
          prepared.check_number !== oldCheck.check_number.trim() ||
          prepared.bank_name !== normalizedBank ||
          prepared.registered_date !== oldCheck.registered_date ||
          prepared.due_date !== oldCheck.due_date ||
          prepared.notes !== normalizedNotes
        ) {
          return {
            success: false,
            error: 'فاکتور دارای چک وصول‌شده است و اطلاعات آن قابل تغییر نیست'
          }
        }
      }

      const totalPaid = preparedPayments.reduce((sum, payment) => sum + payment.amount, 0)
      if (Math.abs(totalPaid - total) > 0.01) {
        return {
          success: false,
          error: `مبلغ پرداختی (${totalPaid}) با مبلغ کل فاکتور (${total}) مطابقت ندارد`
        }
      }

      const newCredit = preparedPayments
        .filter((payment) => payment.is_credit === 1)
        .reduce((sum, payment) => sum + payment.amount, 0)
      if (newCredit > 0 && newCustomerId === null) {
        return { success: false, error: 'برای ثبت نسیه باید مشتری انتخاب شود' }
      }

      const oldCustomerId = existing.customer_id ?? null
      if (oldCustomerId !== newCustomerId && oldAllocated > 0.001) {
        return {
          success: false,
          error: 'فاکتور دارای تسویه نسیه است و تغییر مشتری برای آن مجاز نیست'
        }
      }
      if (
        oldCustomerId !== newCustomerId &&
        oldChecks.some((check) => check.status === 'cleared')
      ) {
        return {
          success: false,
          error: 'فاکتور دارای چک وصول‌شده است و تغییر مشتری برای آن مجاز نیست'
        }
      }
      if (newCredit + 0.001 < oldAllocated) {
        return {
          success: false,
          error: 'مبلغ نسیه جدید نمی‌تواند کمتر از مبلغ تسویه‌شده باشد'
        }
      }

      const newRemaining = Math.max(0, newCredit - oldAllocated)

      const oldQuantities = new Map<number, number>()
      for (const item of oldItems) {
        oldQuantities.set(item.product_id, (oldQuantities.get(item.product_id) ?? 0) + item.quantity)
      }
      const newQuantities = new Map<number, number>()
      for (const item of preparedItems) {
        newQuantities.set(item.product_id, (newQuantities.get(item.product_id) ?? 0) + item.quantity)
      }

      const stockAdjustments: Array<{
        productId: number
        applyDelta: number
        productName: string
      }> = []

      const productIds = new Set([...oldQuantities.keys(), ...newQuantities.keys()])
      for (const productId of productIds) {
        const oldQuantity = oldQuantities.get(productId) ?? 0
        const newQuantity = newQuantities.get(productId) ?? 0
        const difference = newQuantity - oldQuantity
        if (Math.abs(difference) < 1e-9) continue

        const product = getProduct(productId)
        if (!product) {
          return { success: false, error: `Product not found: ${productId}` }
        }
        if (difference > 0 && product.current_stock + oldQuantity < newQuantity - 1e-9) {
          return {
            success: false,
            error: `موجودی کافی نیست برای ${product.name}. موجودی قابل استفاده: ${product.current_stock + oldQuantity}`
          }
        }

        stockAdjustments.push({
          productId,
          applyDelta: oldQuantity - newQuantity,
          productName: product.name
        })
      }

      getDatabase().transaction(() => {
        for (const adjustment of stockAdjustments) {
          models.product!.updateStock(adjustment.productId, adjustment.applyDelta)
          models.inventoryMovement!.create({
            product_id: adjustment.productId,
            type: 'adjustment',
            quantity: adjustment.applyDelta,
            reason: `ویرایش فاکتور ${existing.invoice_number}`,
            user_id: existing.user_id
          })
        }

        models.invoiceItem!.deleteByInvoice(existing.id!)
        for (const item of preparedItems) {
          models.invoiceItem!.create({ invoice_id: existing.id!, ...item })
        }

        models.payment!.deleteByInvoice(existing.id!)
        models.check!.deleteByInvoice(existing.id!)
        const createdPaymentIds: number[] = []
        for (const payment of preparedPayments) {
          createdPaymentIds.push(
            models.payment!.create({
              ...payment,
              invoice_id: existing.id!,
              customer_id: newCustomerId,
              payment_purpose: 'new_invoice'
            })
          )
        }
        for (const preparedCheck of preparedChecks) {
          const oldCheck = preparedCheck.oldCheck
          const preserveCleared = oldCheck?.status === 'cleared'
          models.check!.create({
            customer_id: preparedCheck.customer_id,
            invoice_id: existing.id!,
            payment_id: createdPaymentIds[preparedCheck.paymentIndex],
            check_number: preparedCheck.check_number,
            bank_name: preparedCheck.bank_name,
            amount: preparedCheck.amount,
            registered_date: preparedCheck.registered_date,
            due_date: preparedCheck.due_date,
            notes: preparedCheck.notes,
            status: oldCheck && oldCheck.status !== 'pending' ? oldCheck.status : 'pending',
            cleared_at: preserveCleared ? oldCheck?.cleared_at ?? null : null,
            cleared_shift_id: preserveCleared ? oldCheck?.cleared_shift_id ?? null : null
          })
        }

        if (oldCustomerId === newCustomerId) {
          const creditDelta = newRemaining - oldRemaining
          if (newCustomerId !== null && Math.abs(creditDelta) > 0.001) {
            models.customer!.updateCredit(newCustomerId, creditDelta)
            models.customerTransaction!.create({
              customer_id: newCustomerId,
              type: 'manual_adjustment',
              amount: creditDelta,
              reference_invoice_id: existing.id!,
              description: `ویرایش فاکتور ${existing.invoice_number}`
            })
          }
        } else {
          if (oldCustomerId !== null && oldRemaining > 0.001) {
            models.customer!.updateCredit(oldCustomerId, -oldRemaining)
            models.customerTransaction!.create({
              customer_id: oldCustomerId,
              type: 'manual_adjustment',
              amount: -oldRemaining,
              reference_invoice_id: existing.id!,
              description: `انتقال/ویرایش فاکتور ${existing.invoice_number}`
            })
          }
          if (newCustomerId !== null && newRemaining > 0.001) {
            models.customer!.updateCredit(newCustomerId, newRemaining)
            models.customerTransaction!.create({
              customer_id: newCustomerId,
              type: 'manual_adjustment',
              amount: newRemaining,
              reference_invoice_id: existing.id!,
              description: `ویرایش فاکتور ${existing.invoice_number}`
            })
          }
        }

        models.invoice!.updateById(existing.id!, {
          customer_id: newCustomerId,
          notes: newNotes,
          sale_type: saleType,
          subtotal,
          discount: discountTotal,
          total,
          paid_credit: oldAllocated,
          remaining_credit: newRemaining
        })

        models.activityLog!.create({
          user_id: existing.user_id,
          shift_id: existing.shift_id,
          action: 'EDIT_INVOICE',
          entity_type: 'invoice',
          entity_id: existing.id!,
          details: `Invoice ${existing.invoice_number} updated. Total: ${total}, Discount: ${discountTotal}`
        })
      })()

      return this.getDetails(existing.id!)
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByNumber(invoiceNumber: string): ServiceResult<Invoice> {
    try {
      const data = models.invoice!.findByNumber(invoiceNumber)
      if (!data) {
        return { success: false, error: 'Invoice not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByShift(shiftId: number): ServiceResult<Invoice[]> {
    try {
      const data = models.invoice!.findByShift(shiftId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getCompletedByShift(shiftId: number): ServiceResult<Invoice[]> {
    try {
      const data = models.invoice!.findCompletedByShift(shiftId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  search(query: string): ServiceResult<Invoice[]> {
    try {
      const data = models.invoice!.search(query)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateInvoiceInput): ServiceResult<{ id: number; invoice_number: string }> {
    try {
      const shift = models.shift!.findById(data.shift_id)
      if (!shift) {
        return { success: false, error: 'Shift not found' }
      }
      if (shift.status !== 'open') {
        return { success: false, error: 'Shift is not open' }
      }

      const result = models.invoice!.create(data)
      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  addItem(data: CreateInvoiceItemInput): ServiceResult<{ id: number }> {
    try {
      const invoice = models.invoice!.findById(data.invoice_id)
      if (!invoice) {
        return { success: false, error: 'Invoice not found' }
      }
      if (invoice.status !== 'draft') {
        return { success: false, error: 'Invoice is not in draft status' }
      }

      const product = models.product!.findById(data.product_id)
      if (!product) {
        return { success: false, error: 'Product not found' }
      }

      const id = models.invoiceItem!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  updateItem(itemId: number, data: Partial<InvoiceItem>): ServiceResult {
    try {
      const item = models.invoiceItem!.findById(itemId)
      if (!item) {
        return { success: false, error: 'Invoice item not found' }
      }

      const invoice = models.invoice!.findById(item.invoice_id)
      if (!invoice || invoice.status !== 'draft') {
        return { success: false, error: 'Invoice is not in draft status' }
      }

      models.invoiceItem!.updateById(itemId, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  removeItem(itemId: number): ServiceResult {
    try {
      const item = models.invoiceItem!.findById(itemId)
      if (!item) {
        return { success: false, error: 'Invoice item not found' }
      }

      const invoice = models.invoice!.findById(item.invoice_id)
      if (!invoice || invoice.status !== 'draft') {
        return { success: false, error: 'Invoice is not in draft status' }
      }

      models.invoiceItem!.deleteById(itemId)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getItems(invoiceId: number): ServiceResult<InvoiceItem[]> {
    try {
      const data = models.invoiceItem!.findByInvoice(invoiceId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getInvoiceTotal(invoiceId: number): ServiceResult<{ total: number; item_count: number }> {
    try {
      const total = models.invoiceItem!.getInvoiceTotal(invoiceId)
      const item_count = models.invoiceItem!.getInvoiceItemCount(invoiceId)
      return { success: true, data: { total, item_count } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  complete(data: CompleteInvoiceData): ServiceResult {
    try {
      const invoice = models.invoice!.findById(data.invoice_id)
      if (!invoice) {
        return { success: false, error: 'Invoice not found' }
      }
      if (invoice.status !== 'draft') {
        return { success: false, error: 'Invoice is not in draft status' }
      }

      const items = models.invoiceItem!.findByInvoice(data.invoice_id)
      if (items.length === 0) {
        return { success: false, error: 'Invoice has no items' }
      }

      for (const item of items) {
        const product = models.product!.findById(item.product_id)
        if (!product) {
          return { success: false, error: `Product not found: ${item.product_name}` }
        }
        if (product.current_stock < item.quantity) {
          return {
            success: false,
            error: `Insufficient stock for ${item.product_name}. Available: ${product.current_stock}, Required: ${item.quantity}`
          }
        }
      }

      const totalPaid = data.payments.reduce((sum, p) => sum + p.amount, 0)
      const creditAmount = data.payments
        .filter(p => p.method === 'credit' || p.is_credit === 1)
        .reduce((sum, p) => sum + p.amount, 0)

      const expectedTotal = data.totals.total

      if (totalPaid !== expectedTotal) {
        return {
          success: false,
          error: `Payment mismatch. Paid: ${totalPaid}, Total: ${expectedTotal}`
        }
      }

      if (creditAmount > 0 && !invoice.customer_id) {
        return {
          success: false,
          error: 'Credit payment requires a customer to be selected'
        }
      }

      const checkPayments = data.payments.filter((payment) => payment.method === 'check')
      for (const payment of checkPayments) {
        const checkError = validateCheckFields({
          check_number: payment.check?.check_number,
          amount: payment.amount,
          registered_date: payment.check?.registered_date,
          due_date: payment.check?.due_date
        })
        if (checkError) {
          return { success: false, error: checkError }
        }
      }
      if (checkPayments.length > 0 && !invoice.customer_id) {
        return {
          success: false,
          error: 'برای ثبت فروش چکی باید مشتری انتخاب شود'
        }
      }

      const tips = data.tips ?? []
      for (const tip of tips) {
        const tipError = tipService.validateTipInput(tip)
        if (!tipError.success) {
          return { success: false, error: tipError.error }
        }
      }
      if (tips.length > 0) {
        const shift = models.shift!.findById(invoice.shift_id)
        if (!shift || shift.status !== 'open') {
          return { success: false, error: 'برای ثبت انعام باید شیفت باز باشد' }
        }
      }

      getDatabase().transaction(() => {
        // Complete the invoice with totals
        models.invoice!.complete(data.invoice_id, data.totals)

        // If there's credit, set the remaining_credit on invoice
        if (creditAmount > 0 && invoice.customer_id) {
          models.invoice!.updateById(data.invoice_id, {
            remaining_credit: creditAmount,
            paid_credit: 0
          })
        }

        // Reduce stock and record movements
        for (const item of items) {
          models.product!.reduceStock(item.product_id, item.quantity)

          models.inventoryMovement!.create({
            product_id: item.product_id,
            type: 'sale',
            quantity: -item.quantity,
            reason: `Sale - Invoice ${invoice.invoice_number}`,
            user_id: invoice.user_id
          })
        }

        // Record payments and check records
        for (const payment of data.payments) {
          const paymentId = models.payment!.create({
            ...payment,
            invoice_id: data.invoice_id,
            customer_id: invoice.customer_id ?? null,
            payment_purpose: 'new_invoice'
          })

          if (payment.method === 'check' && payment.check && invoice.customer_id) {
            models.check!.create({
              customer_id: invoice.customer_id,
              invoice_id: data.invoice_id,
              payment_id: paymentId,
              check_number: payment.check.check_number.trim(),
              bank_name: payment.check.bank_name?.trim() || null,
              amount: payment.amount,
              registered_date: payment.check.registered_date,
              due_date: payment.check.due_date,
              notes: payment.check.notes?.trim() || null
            })
          }
        }

        // Update customer credit and record in ledger
        if (creditAmount > 0 && invoice.customer_id) {
          const creditResult = creditService.addCredit({
            customer_id: invoice.customer_id,
            amount: creditAmount,
            invoice_id: data.invoice_id,
            shift_id: invoice.shift_id,
            user_id: invoice.user_id
          })
          if (!creditResult.success) {
            throw new Error(creditResult.error || 'خطا در ثبت نسیه مشتری')
          }
        }

        // Record employee tips collected with this invoice
        for (const tip of tips) {
          const tipResult = tipService.createTip({
            ...tip,
            shift_id: invoice.shift_id,
            invoice_id: data.invoice_id
          })
          if (!tipResult.success) {
            throw new Error(tipResult.error || 'خطا در ثبت انعام')
          }
        }

        // Log activity
        models.activityLog!.create({
          user_id: invoice.user_id,
          shift_id: invoice.shift_id,
          action: 'COMPLETE_INVOICE',
          entity_type: 'invoice',
          entity_id: data.invoice_id,
          details: `Invoice ${invoice.invoice_number} completed. Total: ${data.totals.total}, Discount: ${data.totals.discount}, Credit: ${creditAmount}`
        })
      })()

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  void(data: VoidInvoiceData): ServiceResult {
    try {
      const invoice = models.invoice!.findById(data.invoice_id)
      if (!invoice) {
        return { success: false, error: 'Invoice not found' }
      }
      if (invoice.status === 'voided') {
        return { success: false, error: 'Invoice is already voided' }
      }

      const items = models.invoiceItem!.findByInvoice(data.invoice_id)
      const invoiceChecks = models.check!.findByInvoice(data.invoice_id)
      if (invoiceChecks.some((check) => check.status === 'cleared')) {
        return {
          success: false,
          error: 'فاکتور دارای چک وصول‌شده است و قابل ابطال نیست'
        }
      }

      // Restore stock for each item
      for (const item of items) {
        models.product!.updateStock(item.product_id, item.quantity)

        models.inventoryMovement!.create({
          product_id: item.product_id,
          type: 'return',
          quantity: item.quantity,
          reason: `Void - Invoice ${invoice.invoice_number}`,
          user_id: invoice.user_id
        })
      }

      // Reverse customer credit if applicable
      const payments = models.payment!.findByInvoice(data.invoice_id)
      const creditPayment = payments.find((p) => p.is_credit === 1)
      if (creditPayment && invoice.customer_id) {
        models.customer!.updateCredit(invoice.customer_id, -creditPayment.amount)
      }

      // Remove pending/bounced checks linked to this invoice
      models.check!.deleteByInvoice(data.invoice_id)

      // Void the invoice
      models.invoice!.void(data.invoice_id, data.reason)

      // Log activity
      models.activityLog!.create({
        user_id: invoice.user_id,
        shift_id: invoice.shift_id,
        action: 'VOID_INVOICE',
        entity_type: 'invoice',
        entity_id: data.invoice_id,
        details: `Invoice ${invoice.invoice_number} voided. Reason: ${data.reason ?? 'N/A'}`
      })

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  delete(invoiceId: number): ServiceResult {
    try {
      const invoice = models.invoice!.findById(invoiceId)
      if (!invoice) {
        return { success: false, error: 'فاکتور مورد نظر یافت نشد' }
      }

      const invoiceChecks = models.check!.findByInvoice(invoiceId)
      if (invoiceChecks.some((check) => check.status === 'cleared')) {
        return {
          success: false,
          error: 'فاکتور دارای چک وصول‌شده است و قابل حذف نیست'
        }
      }

      const creditAllocations = models.invoiceCreditPayment!.findByInvoice(invoiceId)
      if (creditAllocations.length > 0) {
        return {
          success: false,
          error: 'فاکتور دارای تسویه نسیه است و قابل حذف نیست'
        }
      }

      const items = models.invoiceItem!.findByInvoice(invoiceId)
      const payments = models.payment!.findByInvoice(invoiceId)
      const creditAmount = payments
        .filter((payment) => payment.method === 'credit' || payment.is_credit === 1)
        .reduce((sum, payment) => sum + payment.amount, 0)
      const restoreStock = invoice.status === 'completed'
      const reverseCustomerCredit =
        invoice.status !== 'voided' && creditAmount > 0 && Boolean(invoice.customer_id)

      getDatabase().transaction(() => {
        if (restoreStock) {
          for (const item of items) {
            models.product!.updateStock(item.product_id, item.quantity)
            models.inventoryMovement!.create({
              product_id: item.product_id,
              type: 'return',
              quantity: item.quantity,
              reason: `حذف فاکتور ${invoice.invoice_number}`,
              user_id: invoice.user_id
            })
          }
        }

        models.customerTransaction!.deleteByInvoice(invoiceId)

        if (reverseCustomerCredit && invoice.customer_id) {
          models.customer!.updateCredit(invoice.customer_id, -creditAmount)
          models.customerTransaction!.create({
            customer_id: invoice.customer_id,
            type: 'manual_adjustment',
            amount: -creditAmount,
            reference_invoice_id: null,
            reference_payment_id: null,
            description: `حذف فاکتور ${invoice.invoice_number}`
          })
        }

        models.tip!.deleteByInvoice(invoiceId)
        models.check!.deleteByInvoice(invoiceId)
        models.payment!.deleteByInvoice(invoiceId)
        models.invoiceItem!.deleteByInvoice(invoiceId)
        models.invoice!.deleteById(invoiceId)

        models.activityLog!.create({
          user_id: invoice.user_id,
          shift_id: invoice.shift_id,
          action: 'DELETE_INVOICE',
          entity_type: 'invoice',
          entity_id: invoiceId,
          details: `Invoice ${invoice.invoice_number} deleted. Total: ${invoice.total}`
        })
      })()

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getShiftTotals(shiftId: number): ServiceResult<{
    total_invoices: number
    total_subtotal: number
    total_discount: number
    total_sales: number
  }> {
    try {
      const data = models.invoice!.getShiftTotals(shiftId)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const invoiceService = new InvoiceService()
