import { models } from '../database'
import type { ServiceResult } from './service-result'
import type {
  Invoice,
  InvoiceItem,
  CreateInvoiceInput,
  CompleteInvoiceInput,
  CreateInvoiceItemInput,
  CreatePaymentInput
} from '../../shared/types'
import { creditService } from './credit.service'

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

      // Record payments
      for (const payment of data.payments) {
        models.payment!.create({
          ...payment,
          invoice_id: data.invoice_id,
          customer_id: invoice.customer_id ?? null,
          payment_purpose: 'new_invoice'
        })
      }

      // Update customer credit and record in ledger
      if (creditAmount > 0 && invoice.customer_id) {
        creditService.addCredit({
          customer_id: invoice.customer_id,
          amount: creditAmount,
          invoice_id: data.invoice_id,
          shift_id: invoice.shift_id,
          user_id: invoice.user_id
        })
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
