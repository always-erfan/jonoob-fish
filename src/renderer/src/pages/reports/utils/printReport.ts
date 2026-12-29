import type { ShiftReport } from 'src/shared/types'
import { formatJalali } from '@/libs/jalali'
import { formatNumber } from '@/libs/format'

export const formatPrintNumber = (value: number) => formatNumber(Math.round(value))

export const formatQuantity = (value: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)

export const unitLabel = (unit: string) => (unit === 'package' ? 'بسته' : 'عدد')

export const persianDigits = (value: string | number) =>
    String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])

export const signedOption = (value: number | null, zeroText = '۰') => {
    if (value === null || value === undefined) return ''
    if (Math.abs(value) < 0.5) return zeroText
    return value < 0
        ? `${formatPrintNumber(Math.abs(value))} کسری`
        : `${formatPrintNumber(value)} اضافی`
}

export const shortDocumentNumber = (value: string) => {
    const match = value.match(/^(?:INV-\d+-)?(\d+)$/i)
    return persianDigits(match ? match[1] : value)
}

export const CARD_ROW_LABELS = [
    'ملت',
    'ملی',
    'ملت اصغر',
    'واریزی',
    'کالابرگ',
    'اصفهان کارت'
] as const

export type CardRowLabel = (typeof CARD_ROW_LABELS)[number]

export function classifyBankCard(bankName: string, holderName?: string | null): CardRowLabel {
    const haystack = `${bankName} ${holderName ?? ''}`.toLowerCase()
    if (haystack.includes('اصفهان')) return 'اصفهان کارت'
    if (haystack.includes('کالا')) return 'کالابرگ'
    if (haystack.includes('اصغر')) return 'ملت اصغر'
    if (haystack.includes('ملی') || haystack.includes('melli')) return 'ملی'
    if (haystack.includes('ملت') || haystack.includes('mellat')) return 'ملت'
    return 'ملت'
}

export function getCardLabelClass(label: CardRowLabel | undefined) {
    return `rd-card-label${
        label === 'واریزی' || label === 'کالابرگ' || label === 'اصفهان کارت'
            ? ' rd-card-label-small'
            : ''
    }`
}

export function getDataRowClass(index: number) {
    const heightClass =
        index <= 10 ? 'rd-r454' : index === 11 ? 'rd-r330' : 'rd-r450'
    return [
        heightClass,
        index === 5 ? 'rd-expense-last' : '',
        index === 12 ? 'rd-data-last' : ''
    ]
        .filter(Boolean)
        .join(' ')
}

export function createPrintReportModel(report: ShiftReport) {
    const sb = report.scale_breakdown
    const additions = sb.additions
    const deductions = sb.deductions

    const startDate = new Date(report.start_time)
    const weekday = startDate.toLocaleDateString('fa-IR', { weekday: 'long' })
    const jalaliDate = persianDigits(formatJalali(report.start_time))
    const isMorning = report.shift_type === 'morning'
    const shiftTitle = isMorning ? 'صبح' : 'عصر'

    const creditRows = (report.credit_sales_items ?? []).slice(0, 13)
    const settlementRows = (report.settlements?.payments ?? []).slice(0, 13)
    const expenseRows = (report.expense_items ?? []).slice(0, 6)
    const nonWeightedItems = report.non_weighted_sales_items ?? []
    const nonWeightedTotal = nonWeightedItems.reduce((sum, item) => sum + item.total_sales, 0)

    const cardTotals: Record<CardRowLabel, number> = {
        ملت: 0,
        ملی: 0,
        'ملت اصغر': 0,
        'واریزی': 0,
        کالابرگ: 0,
        'اصفهان کارت': 0
    }

    for (const card of report.bank_card_summary) {
        const label = classifyBankCard(card.bank_name)
        cardTotals[label] += card.total
    }

    // The paper form has a single electronic receipts row. Transfers and mixed
    // payments are not separately printed on the form, so they belong to واریزی.
    cardTotals['واریزی'] = deductions.transfer_payments + deductions.mixed_payments
    const cardReaderTotal =
        deductions.card_payments + deductions.transfer_payments + deductions.mixed_payments

    const checkSettledAsghar = settlementRows
        .filter(
            (payment) =>
                (payment.source === 'check' || payment.method === 'check') &&
                payment.customer_name.includes('اصغر تقی پور')
        )
        .reduce((sum, payment) => sum + payment.amount, 0)
    const checkTotal = deductions.check_payments
    const generalCheckTotal = Math.max(0, checkTotal - checkSettledAsghar)

    const displayExpenses =
        deductions.expenses + deductions.tips_paid + deductions.previous_tips_paid
    const displayMiscSales =
        additions.miscellaneous_sales + additions.non_weighted_sales + additions.tips_collected
    const cashReceived = report.cash_reconciliation.cash_received
    const difference = report.cash_reconciliation.difference

    return {
        report,
        sb,
        additions,
        deductions,
        weekday,
        jalaliDate,
        isMorning,
        shiftTitle,
        creditRows,
        settlementRows,
        expenseRows,
        nonWeightedItems,
        nonWeightedTotal,
        cardTotals,
        cardReaderTotal,
        checkSettledAsghar,
        generalCheckTotal,
        displayExpenses,
        displayMiscSales,
        cashReceived,
        difference
    }
}

export type PrintReportModel = ReturnType<typeof createPrintReportModel>
