import { models, getDatabase } from '../database'
import type { ServiceResult } from './service-result'
import type {
  CreateTipInput,
  SettleTipInput,
  Tip,
  TipOverview,
  TipPaymentMethod
} from '../../shared/types'

const roundMoney = (value: number) => Math.round(value * 100) / 100

export interface NormalizedTipInput {
  employee_name: string
  amount: number
  method: TipPaymentMethod
  bank_card_id: number | null
  note: string | null
  pay_immediately: boolean
}

export class TipService {
  validateTipInput(input: {
    employee_name?: string
    amount?: number
    method?: string
    bank_card_id?: number | null
    note?: string | null
    pay_immediately?: boolean
  }): { success: true; data: NormalizedTipInput } | { success: false; error: string } {
    const employeeName = input.employee_name?.trim() || ''
    if (!employeeName) {
      return { success: false, error: 'نام کارمند برای انعام الزامی است' }
    }

    const amount = Number(input.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, error: 'مبلغ انعام باید بیشتر از صفر باشد' }
    }

    if (input.method !== 'cash' && input.method !== 'card') {
      return { success: false, error: 'روش دریافت انعام نامعتبر است' }
    }

    const bankCardId = input.bank_card_id ?? null
    if (input.method === 'card') {
      if (bankCardId === null) {
        return { success: false, error: 'برای انعام کارتی، کارت بانکی را انتخاب کنید' }
      }
      const card = models.bankCard!.findById(bankCardId)
      if (!card) {
        return { success: false, error: 'کارت بانکی انتخاب‌شده برای انعام یافت نشد' }
      }
    }

    return {
      success: true,
      data: {
        employee_name: employeeName,
        amount: roundMoney(amount),
        method: input.method,
        bank_card_id: input.method === 'card' ? bankCardId : null,
        note: input.note?.trim() || null,
        pay_immediately: input.pay_immediately === true
      }
    }
  }

  createTip(input: CreateTipInput): ServiceResult<{ id: number }> {
    try {
      const validation = this.validateTipInput(input)
      if (!validation.success) {
        return { success: false, error: validation.error }
      }

      const shift = input.shift_id
        ? models.shift!.findById(input.shift_id)
        : models.shift!.findOpenShift()
      if (!shift) {
        return { success: false, error: 'برای ثبت انعام باید شیفت باز باشد' }
      }
      if (shift.status !== 'open') {
        return { success: false, error: 'شیفت جاری باز نیست' }
      }

      if (input.invoice_id) {
        const invoice = models.invoice!.findById(input.invoice_id)
        if (!invoice) {
          return { success: false, error: 'فاکتور مرتبط با انعام یافت نشد' }
        }
        if (invoice.shift_id !== shift.id) {
          return { success: false, error: 'فاکتور با شیفت ثبت انعام هم‌خوانی ندارد' }
        }
      }

      const tipData = validation.data
      const id = getDatabase().transaction(() => {
        const tipId = models.tip!.create({
          shift_id: shift.id!,
          invoice_id: input.invoice_id ?? null,
          employee_name: tipData.employee_name,
          amount: tipData.amount,
          method: tipData.method,
          bank_card_id: tipData.bank_card_id,
          note: tipData.note
        })

        if (tipData.pay_immediately) {
          models.tip!.createPayout({
            tip_id: tipId,
            shift_id: shift.id!,
            employee_name: tipData.employee_name,
            amount: tipData.amount,
            note: tipData.note ?? 'پرداخت فوری انعام'
          })
          models.tip!.updatePaidAmount(tipId, tipData.amount)
        }

        models.activityLog!.create({
          user_id: shift.user_id,
          shift_id: shift.id!,
          action: 'TIP_COLLECTED',
          entity_type: 'tip',
          entity_id: tipId,
          details: `Tip collected for ${tipData.employee_name}. Amount: ${tipData.amount}${
            tipData.pay_immediately ? ' (paid immediately)' : ''
          }`
        })

        return tipId
      })()

      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  settleTips(input: SettleTipInput): ServiceResult<{
    paid_amount: number
    remaining_amount: number
  }> {
    try {
      const employeeName = input.employee_name?.trim() || ''
      if (!employeeName) {
        return { success: false, error: 'نام کارمند الزامی است' }
      }

      const amount = roundMoney(Number(input.amount))
      if (!Number.isFinite(amount) || amount <= 0) {
        return { success: false, error: 'مبلغ پرداخت انعام باید بیشتر از صفر باشد' }
      }

      const shift = input.shift_id
        ? models.shift!.findById(input.shift_id)
        : models.shift!.findOpenShift()
      if (!shift) {
        return { success: false, error: 'برای پرداخت انعام باید شیفت باز باشد' }
      }
      if (shift.status !== 'open') {
        return { success: false, error: 'شیفت جاری باز نیست' }
      }

      const outstandingTips = models.tip!.findOutstandingByEmployee(employeeName)
      const totalOutstanding = outstandingTips.reduce(
        (sum, tip) => sum + Math.max(0, tip.amount - tip.paid_amount),
        0
      )
      if (totalOutstanding <= 0.001) {
        return { success: false, error: 'برای این کارمند انعام پرداخت‌نشده‌ای وجود ندارد' }
      }
      if (amount > totalOutstanding + 0.001) {
        return {
          success: false,
          error: `مبلغ پرداخت (${amount}) بیشتر از مانده انعام (${roundMoney(totalOutstanding)}) است`
        }
      }

      const note = input.note?.trim() || null
      const paidFromPrevious = outstandingTips.some((tip) => tip.shift_id !== shift.id)

      getDatabase().transaction(() => {
        let remainingToPay = amount
        for (const tip of outstandingTips) {
          if (remainingToPay <= 0.001) break
          const tipRemaining = Math.max(0, tip.amount - tip.paid_amount)
          const allocation = Math.min(tipRemaining, remainingToPay)
          if (allocation <= 0.001) continue

          models.tip!.createPayout({
            tip_id: tip.id!,
            shift_id: shift.id!,
            employee_name: employeeName,
            amount: roundMoney(allocation),
            note
          })
          models.tip!.updatePaidAmount(tip.id!, roundMoney(tip.paid_amount + allocation))
          remainingToPay -= allocation
        }

        models.activityLog!.create({
          user_id: shift.user_id,
          shift_id: shift.id!,
          action: 'PAY_TIP',
          entity_type: 'tip',
          entity_id: null,
          details: `Tip payout to ${employeeName}. Amount: ${amount}${
            paidFromPrevious ? ' (from previous tip balance)' : ''
          }`
        })
      })()

      const remaining = Math.max(0, totalOutstanding - amount)
      return {
        success: true,
        data: {
          paid_amount: amount,
          remaining_amount: roundMoney(remaining)
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getOverview(shiftId?: number): ServiceResult<TipOverview> {
    try {
      const shift = shiftId
        ? models.shift!.findById(shiftId)
        : models.shift!.findOpenShift()

      return {
        success: true,
        data: {
          outstanding_total: models.tip!.getOutstandingTotal(),
          employees: models.tip!.getEmployeeBalances(),
          current_shift: shift ? models.tip!.getShiftSummary(shift.id!) : null,
          tips: models.tip!.findAll(),
          payouts: models.tip!.findAllPayouts()
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByShift(shiftId: number): ServiceResult<Tip[]> {
    try {
      return { success: true, data: models.tip!.findByShift(shiftId) }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAll(): ServiceResult<Tip[]> {
    try {
      return { success: true, data: models.tip!.findAll() }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const tipService = new TipService()
