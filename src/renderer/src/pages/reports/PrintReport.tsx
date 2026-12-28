import type { ShiftReport } from 'src/shared/types'
import { formatJalali } from '@/libs/jalali'

const formatNumber = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatQuantity = (value: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)

const expenseCategoryLabels: Record<string, string> = {
    purchase: 'خرید',
    transport: 'حمل و نقل',
    maintenance: 'تعمیرات',
    utilities: 'آب و برق',
    other: 'سایر',
}

const paymentMethodLabels: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت بانکی',
    credit: 'نسیه',
    transfer: 'انتقال وجه',
    mixed: 'ترکیبی',
    check: 'چک',
}

const shiftTypeLabels: Record<string, string> = {
    morning: 'صبح',
    evening: 'عصر',
}

const shiftStatusLabels: Record<string, string> = {
    open: 'باز',
    closed: 'بسته',
}

const money = (value: number) => `${formatNumber(value)} تومان`
const deduction = (value: number) =>
    value === 0 ? money(0) : `-${money(value)}`
const addition = (value: number) =>
    value === 0 ? money(0) : `+${money(value)}`
const signedMoney = (value: number) =>
    value < 0 ? `-${money(Math.abs(value))}` : money(value)

type SummaryRow = {
    label: string
    value: string
    bold?: boolean
    tone?: 'default' | 'negative' | 'positive'
    highlight?: boolean
}

function SummaryTable({ rows }: { rows: SummaryRow[] }) {
    return (
        <table className="rp-table">
            <tbody>
                {rows.map((row, index) => (
                    <tr
                        key={`${row.label}-${index}`}
                        className={row.highlight ? 'rp-summary-highlight' : ''}
                    >
                        <td className={row.bold ? 'rp-bold' : ''}>{row.label}</td>
                        <td
                            className={`rp-num ${row.bold ? 'rp-bold' : ''} ${
                                row.tone === 'negative'
                                    ? 'rp-negative'
                                    : row.tone === 'positive'
                                      ? 'rp-positive'
                                      : ''
                            }`}
                        >
                            {row.value}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

export function PrintReport({ report }: { report: ShiftReport }) {
    const sb = report.scale_breakdown
    const bankCardById = new Map(
        report.bank_card_summary.map((card) => [card.bank_card_id, card])
    )

    const startDate = new Date(report.start_time)
    const endDate = report.end_time ? new Date(report.end_time) : null
    const startDateStr = startDate.toLocaleDateString('fa-IR')
    const startTimeStr = startDate.toLocaleTimeString('fa-IR', {
        hour: '2-digit',
        minute: '2-digit',
    })
    const endTimeStr = endDate
        ? endDate.toLocaleTimeString('fa-IR', {
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—'

    const salesRows = report.sales_by_product ?? []
    const salesTotal = salesRows.reduce((sum, row) => sum + row.total_sales, 0)

    const settlements = report.settlements?.payments ?? []
    const settlementsTotal = report.settlements?.total_amount ?? sb.additions.settlements
    const tipSummary = report.tip_summary
    const hasTipActivity =
        tipSummary.collected_total > 0 || tipSummary.paid_total > 0

    const formatSettlementMethod = (method: string, bankCardId?: number | null) => {
        const label = paymentMethodLabels[method] ?? method
        if (method !== 'card' || !bankCardId) return label

        const card = bankCardById.get(bankCardId)
        if (!card) return label

        return `${label} - ${card.bank_name} ****${card.card_number.slice(-4)}`
    }

    const paymentRows = [
        { label: 'نقدی', data: report.payment_summary.cash },
        { label: 'کارت بانکی', data: report.payment_summary.card },
        { label: 'انتقال وجه', data: report.payment_summary.transfer },
        { label: 'پرداخت ترکیبی', data: report.payment_summary.mixed },
        { label: 'چک', data: report.payment_summary.check },
        { label: 'نسیه', data: report.payment_summary.credit },
    ]

    const cardTotal = report.bank_card_summary.reduce(
        (sum, card) => sum + card.total,
        0
    )
    const cardTransactionCount = report.bank_card_summary.reduce(
        (sum, card) => sum + card.count,
        0
    )

    const salesCreditRows: SummaryRow[] = [
        {
            label: 'تعداد فاکتورهای تکمیل‌شده',
            value: formatNumber(report.sales_summary.total_invoices),
        },
        {
            label: 'جمع فروش خالص',
            value: money(report.sales_summary.net_sales),
            bold: true,
        },
        {
            label: 'جمع تخفیف',
            value: money(report.sales_summary.discount),
        },
        {
            label: 'فروش نسیه',
            value: money(report.credit_summary.total_credit_sales),
        },
        {
            label: 'فروش چکی',
            value: money(report.check_summary.total_check_sales),
        },
        {
            label: 'چک‌های وصول‌شده در شیفت',
            value: money(report.check_summary.total_check_settled),
        },
        {
            label: 'نسیه تسویه‌شده در شیفت',
            value: money(report.credit_summary.total_credit_settled),
        },
        {
            label: 'مانده نسیه فاکتورهای این شیفت',
            value: money(report.credit_summary.outstanding_credit),
        },
        {
            label: 'فاکتورهای ابطالی',
            value: `${formatNumber(report.void_summary.count)} مورد / ${money(
                report.void_summary.total
            )}`,
        },
    ]

    const scaleRows: SummaryRow[] = [
        {
            label: 'کل مبلغ ثبت‌شده ترازو',
            value: money(sb.total_scale_amount),
            bold: true,
        },
        ...(sb.is_scale_amount_overridden
            ? [
                  {
                      label: 'مبلغ محاسبه خودکار ترازو',
                      value: money(sb.computed_scale_amount),
                  },
              ]
            : []),
        {
            label: 'کسر: کارتخوان',
            value: deduction(sb.deductions.card_payments),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: انتقال وجه',
            value: deduction(sb.deductions.transfer_payments),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: پرداخت ترکیبی',
            value: deduction(sb.deductions.mixed_payments),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: چک‌ها (فروش و وصول‌شده)',
            value: deduction(sb.deductions.check_payments),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: برگشتی اقلام وزن‌دار',
            value: deduction(sb.deductions.voided_invoices),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: هزینه‌ها',
            value: deduction(sb.deductions.expenses),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: فروش نسیه',
            value: deduction(sb.deductions.credit_sales),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: تخفیف',
            value: deduction(sb.deductions.discounts),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: پرداخت انعام همین شیفت',
            value: deduction(sb.deductions.tips_paid),
            tone: 'negative' as const,
        },
        {
            label: 'کسر: نسیه از انعام قبل',
            value: deduction(sb.deductions.previous_tips_paid),
            tone: 'negative' as const,
        },
        {
            label: 'جمع کسورات',
            value: deduction(sb.total_deductions),
            bold: true,
            tone: 'negative',
        },
        {
            label: 'مانده پس از کسورات',
            value: signedMoney(sb.after_deductions),
            bold: true,
            tone: sb.after_deductions < 0 ? 'negative' : 'default',
        },
        {
            label: 'افزودن: فروش بدون پرینت',
            value: addition(sb.additions.non_printed_sales),
            tone: 'positive',
        },
        {
            label: 'افزودن: فروش اقلام بدون وزن (متفرقه)',
            value: addition(
                sb.additions.miscellaneous_sales + sb.additions.non_weighted_sales
            ),
            tone: 'positive',
        },
        {
            label: 'افزودن: وصول مطالبات (تسویه نسیه و چک)',
            value: addition(sb.additions.settlements),
            tone: 'positive',
        },
        {
            label: 'افزودن: انعام کارکنان دریافتی',
            value: addition(sb.additions.tips_collected),
            tone: 'positive',
        },
        {
            label: 'جمع اضافات',
            value: addition(sb.total_additions),
            bold: true,
            tone: 'positive',
        },
        {
            label: 'دریافتی نقدی از صندوقدار',
            value: money(sb.cash_from_cashier),
            bold: true,
            highlight: true,
        },
    ]

    const difference = report.cash_reconciliation.difference
    const differenceText =
        difference === null
            ? 'ثبت نشده'
            : difference < 0
              ? `${money(Math.abs(difference))} (کسری)`
              : difference > 0
                ? `${money(difference)} (اضافی)`
                : 'تراز'
    const differenceTone =
        difference === null ? '' : difference < 0 ? 'rp-bad' : 'rp-good'

    return (
        <div className="report-print hidden print:block" dir="rtl">
            <style>{`
                .report-print {
                    color: #111827;
                    font-family: IRANSansX, sans-serif;
                    font-size: 10px;
                    line-height: 1.55;
                }
                .report-print * { box-sizing: border-box; }
                .report-print .rp-header {
                    border: 2px solid #111827;
                    border-radius: 7px;
                    overflow: hidden;
                    margin-bottom: 8px;
                    break-inside: avoid;
                }
                .report-print .rp-header-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 7px 10px;
                }
                .report-print .rp-brand {
                    font-size: 16px;
                    font-weight: 800;
                    letter-spacing: -0.01em;
                }
                .report-print .rp-doc-title {
                    margin-top: 1px;
                    color: #4b5563;
                    font-size: 10px;
                    font-weight: 600;
                }
                .report-print .rp-shift-badge {
                    border: 1px solid #111827;
                    border-radius: 999px;
                    padding: 2px 10px;
                    font-size: 9.5px;
                    font-weight: 700;
                    white-space: nowrap;
                }
                .report-print .rp-meta {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 1px;
                    border-top: 1px solid #111827;
                    background: #d1d5db;
                }
                .report-print .rp-meta-item {
                    background: #ffffff;
                    padding: 4px 9px;
                }
                .report-print .rp-meta-label {
                    color: #6b7280;
                    font-size: 8.5px;
                }
                .report-print .rp-meta-value {
                    margin-top: 1px;
                    font-size: 10.5px;
                    font-weight: 700;
                    white-space: nowrap;
                }
                .report-print .rp-section {
                    border: 1px solid #111827;
                    border-radius: 7px;
                    overflow: hidden;
                    margin-bottom: 8px;
                    break-inside: avoid;
                }
                .report-print .rp-section-header {
                    display: flex;
                    align-items: baseline;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 4px 9px;
                    border-bottom: 1px solid #111827;
                    background: #f3f4f6;
                }
                .report-print .rp-section-title {
                    font-size: 11px;
                    font-weight: 800;
                }
                .report-print .rp-section-subtitle {
                    color: #4b5563;
                    font-size: 8.5px;
                }
                .report-print .rp-table {
                    width: 100%;
                    border-collapse: collapse;
                }
                .report-print .rp-table th {
                    padding: 4px 7px;
                    border-bottom: 1px solid #d1d5db;
                    background: #f9fafb;
                    color: #374151;
                    font-size: 9px;
                    font-weight: 700;
                    text-align: right;
                }
                .report-print .rp-table td {
                    padding: 4px 7px;
                    border-bottom: 1px solid #e5e7eb;
                    vertical-align: middle;
                }
                .report-print .rp-table tbody tr:last-child td {
                    border-bottom: 0;
                }
                .report-print .rp-table tfoot td {
                    padding: 5px 7px;
                    border-top: 1px solid #111827;
                    background: #f3f4f6;
                    font-weight: 800;
                }
                .report-print .rp-table tr {
                    break-inside: avoid;
                }
                .report-print .rp-num {
                    direction: ltr;
                    font-variant-numeric: tabular-nums;
                    text-align: left;
                    white-space: nowrap;
                }
                .report-print .rp-bold { font-weight: 800; }
                .report-print .rp-negative { color: #b91c1c; }
                .report-print .rp-positive { color: #15803d; }
                .report-print .rp-empty {
                    padding: 10px 8px !important;
                    color: #6b7280;
                    font-size: 9.5px;
                    text-align: center !important;
                }
                .report-print .rp-grid-2 {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 8px;
                    align-items: start;
                    margin-bottom: 8px;
                }
                .report-print .rp-grid-2 > .rp-section {
                    margin-bottom: 0;
                }
                .report-print .rp-summary-highlight td {
                    background: #f3f4f6;
                    font-size: 11px;
                    border-top: 1px solid #111827;
                }
                .report-print .rp-cash-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 1px;
                    background: #d1d5db;
                }
                .report-print .rp-cash-item {
                    padding: 6px 9px;
                    background: #ffffff;
                }
                .report-print .rp-cash-label {
                    color: #4b5563;
                    font-size: 8.5px;
                }
                .report-print .rp-cash-value {
                    margin-top: 2px;
                    font-size: 12px;
                    font-weight: 800;
                    font-variant-numeric: tabular-nums;
                }
                .report-print .rp-cash-item.rp-highlight {
                    background: #f3f4f6;
                }
                .report-print .rp-good .rp-cash-value { color: #15803d; }
                .report-print .rp-bad .rp-cash-value { color: #b91c1c; }
                .report-print .rp-footer {
                    display: grid;
                    grid-template-columns: 1.4fr 1fr;
                    gap: 8px;
                    break-inside: avoid;
                }
                .report-print .rp-notes,
                .report-print .rp-signatures {
                    border: 1px solid #111827;
                    border-radius: 7px;
                    padding: 6px 9px;
                }
                .report-print .rp-box-title {
                    margin-bottom: 3px;
                    font-size: 9.5px;
                    font-weight: 800;
                }
                .report-print .rp-notes-content {
                    min-height: 40px;
                    color: #374151;
                    font-size: 9.5px;
                    white-space: pre-wrap;
                }
                .report-print .rp-signatures {
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    gap: 18px;
                }
                .report-print .rp-sign-line {
                    border-top: 1px dashed #6b7280;
                    padding-top: 3px;
                    color: #374151;
                    font-size: 9px;
                }
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 7mm;
                    }
                    html,
                    body,
                    #root {
                        height: auto !important;
                        min-height: 0 !important;
                        background: #ffffff !important;
                    }
                    body {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    .app-shell,
                    .app-main {
                        display: block !important;
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                        background: #ffffff !important;
                    }
                    .app-main > main {
                        height: auto !important;
                        overflow: visible !important;
                        padding: 0 !important;
                    }
                }
            `}</style>

            <header className="rp-header">
                <div className="rp-header-top">
                    <div>
                        <div className="rp-brand">ماهی و میگوی تازه جنوب</div>
                        <div className="rp-doc-title">گزارش پایان شیفت</div>
                    </div>
                    <div className="rp-shift-badge">
                        شیفت {shiftTypeLabels[report.shift_type] ?? report.shift_type} •{' '}
                        {shiftStatusLabels[report.status] ?? report.status}
                    </div>
                </div>
                <div className="rp-meta">
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">شماره شیفت</div>
                        <div className="rp-meta-value">{formatNumber(report.shift_id)}</div>
                    </div>
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">تاریخ</div>
                        <div className="rp-meta-value">{startDateStr}</div>
                    </div>
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">ساعت شیفت</div>
                        <div className="rp-meta-value">
                            {startTimeStr} تا {endTimeStr}
                        </div>
                    </div>
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">صندوق‌دار</div>
                        <div className="rp-meta-value">{report.user_name}</div>
                    </div>
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">تعداد فاکتورهای تکمیل‌شده</div>
                        <div className="rp-meta-value">
                            {formatNumber(report.sales_summary.total_invoices)}
                        </div>
                    </div>
                    <div className="rp-meta-item">
                        <div className="rp-meta-label">فاکتورهای ابطالی</div>
                        <div className="rp-meta-value">
                            {formatNumber(report.void_summary.count)} مورد
                        </div>
                    </div>
                </div>
            </header>

            <section className="rp-section">
                <div className="rp-section-header">
                    <span className="rp-section-title">فروش‌ها</span>
                    <span className="rp-section-subtitle">
                        اقلام فروش‌رفته در فاکتورهای تکمیل‌شده
                    </span>
                </div>
                <table className="rp-table">
                    <thead>
                        <tr>
                            <th style={{ width: '7%' }}>ردیف</th>
                            <th>نام کالا</th>
                            <th style={{ width: '18%' }}>مقدار</th>
                            <th style={{ width: '22%' }}>مبلغ (تومان)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {salesRows.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="rp-empty">
                                    فروشی در این شیفت ثبت نشده است
                                </td>
                            </tr>
                        ) : (
                            salesRows.map((row, index) => (
                                <tr key={`${row.product_name}-${index}`}>
                                    <td>{formatNumber(index + 1)}</td>
                                    <td>{row.product_name}</td>
                                    <td>{formatQuantity(row.total_quantity)}</td>
                                    <td className="rp-num">{formatNumber(row.total_sales)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colSpan={3}>جمع فروش اقلام</td>
                            <td className="rp-num">{money(salesTotal)}</td>
                        </tr>
                    </tfoot>
                </table>
            </section>

            <div className="rp-grid-2">
                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">آورده‌ها</span>
                        <span className="rp-section-subtitle">
                            وصول نسیه مشتریان و چک‌های وصول‌شده
                        </span>
                    </div>
                    <table className="rp-table">
                        <thead>
                            <tr>
                                <th>نام مشتری</th>
                                <th style={{ width: '38%' }}>روش تسویه</th>
                                <th style={{ width: '28%' }}>مبلغ (تومان)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {settlements.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="rp-empty">
                                        در این شیفت تسویه نسیه یا چکی ثبت نشده است
                                    </td>
                                </tr>
                            ) : (
                                settlements.map((payment) => (
                                    <tr
                                        key={`${payment.source ?? 'credit'}-${payment.payment_id}`}
                                    >
                                        <td>{payment.customer_name}</td>
                                        <td>
                                            {payment.source === 'check'
                                                ? `چک ${payment.check_number ?? ''}${
                                                      payment.due_date
                                                          ? ` - سررسید ${formatJalali(payment.due_date)}`
                                                          : ''
                                                  }`
                                                : formatSettlementMethod(
                                                      payment.method,
                                                      payment.bank_card_id
                                                  )}
                                        </td>
                                        <td className="rp-num">
                                            {formatNumber(payment.amount)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={2}>جمع آورده‌ها</td>
                                <td className="rp-num">{money(settlementsTotal)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </section>

                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">هزینه‌ها</span>
                        <span className="rp-section-subtitle">
                            هزینه‌های ثبت‌شده در این شیفت
                        </span>
                    </div>
                    <table className="rp-table">
                        <thead>
                            <tr>
                                <th>دسته‌بندی</th>
                                <th style={{ width: '20%' }}>تعداد</th>
                                <th style={{ width: '32%' }}>مبلغ (تومان)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.expense_summary.by_category.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="rp-empty">
                                        هزینه‌ای در این شیفت ثبت نشده است
                                    </td>
                                </tr>
                            ) : (
                                report.expense_summary.by_category.map((expense) => (
                                    <tr key={expense.category}>
                                        <td>
                                            {expenseCategoryLabels[expense.category] ??
                                                expense.category}
                                        </td>
                                        <td>{formatNumber(expense.count)}</td>
                                        <td className="rp-num">
                                            {formatNumber(expense.total)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={2}>جمع هزینه‌ها</td>
                                <td className="rp-num">
                                    {money(report.expense_summary.total)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </section>
            </div>

            {hasTipActivity && (
                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">انعام کارکنان</span>
                        <span className="rp-section-subtitle">
                            انعام‌های دریافتی و پرداختی در این شیفت
                        </span>
                    </div>
                    <table className="rp-table">
                        <thead>
                            <tr>
                                <th style={{ width: '18%' }}>نوع</th>
                                <th>کارمند</th>
                                <th style={{ width: '18%' }}>فاکتور</th>
                                <th style={{ width: '18%' }}>روش / شرح</th>
                                <th style={{ width: '22%' }}>مبلغ (تومان)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tipSummary.collected_items.map((tip) => (
                                <tr key={`collected-${tip.tip_id}`}>
                                    <td>انعام دریافتی</td>
                                    <td>{tip.employee_name}</td>
                                    <td>{tip.invoice_number ?? '—'}</td>
                                    <td>
                                        {paymentMethodLabels[tip.method] ?? tip.method}
                                    </td>
                                    <td className="rp-num">{formatNumber(tip.amount)}</td>
                                </tr>
                            ))}
                            {tipSummary.payout_items.map((payout) => (
                                <tr key={`payout-${payout.payout_id}`}>
                                    <td>
                                        {payout.is_previous_shift
                                            ? 'نسیه از انعام قبل'
                                            : 'پرداخت انعام'}
                                    </td>
                                    <td>{payout.employee_name}</td>
                                    <td>{payout.invoice_number ?? '—'}</td>
                                    <td>
                                        {payout.is_previous_shift
                                            ? 'نسیه از انعام قبل'
                                            : 'انعام همین شیفت'}
                                    </td>
                                    <td className="rp-num">{formatNumber(payout.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={4}>
                                    جمع دریافتی / پرداختی / نسیه از انعام قبل
                                </td>
                                <td className="rp-num">
                                    {formatNumber(tipSummary.collected_total)} /{' '}
                                    {formatNumber(tipSummary.paid_total)} /{' '}
                                    {formatNumber(tipSummary.paid_from_previous)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </section>
            )}

            <div className="rp-grid-2">
                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">کارت‌خوان</span>
                        <span className="rp-section-subtitle">
                            پرداخت‌های کارتی فاکتورها و تسویه نسیه
                        </span>
                    </div>
                    <table className="rp-table">
                        <thead>
                            <tr>
                                <th>بانک</th>
                                <th style={{ width: '24%' }}>شماره کارت</th>
                                <th style={{ width: '18%' }}>تعداد</th>
                                <th style={{ width: '28%' }}>مبلغ (تومان)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.bank_card_summary.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="rp-empty">
                                        تراکنش کارتخوانی ثبت نشده است
                                    </td>
                                </tr>
                            ) : (
                                report.bank_card_summary.map((card) => (
                                    <tr key={card.bank_card_id}>
                                        <td>{card.bank_name}</td>
                                        <td className="rp-num">
                                            ****{card.card_number.slice(-4)}
                                        </td>
                                        <td>{formatNumber(card.count)}</td>
                                        <td className="rp-num">
                                            {formatNumber(card.total)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={2}>جمع کارت‌خوان</td>
                                <td>{formatNumber(cardTransactionCount)}</td>
                                <td className="rp-num">{money(cardTotal)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </section>

                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">خلاصه دریافت‌های فاکتورها</span>
                        <span className="rp-section-subtitle">به تفکیک روش پرداخت</span>
                    </div>
                    <table className="rp-table">
                        <thead>
                            <tr>
                                <th>روش پرداخت</th>
                                <th style={{ width: '22%' }}>تعداد</th>
                                <th style={{ width: '32%' }}>مبلغ (تومان)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paymentRows.map((row) => (
                                <tr key={row.label}>
                                    <td>{row.label}</td>
                                    <td>{formatNumber(row.data.count)}</td>
                                    <td className="rp-num">
                                        {formatNumber(row.data.total)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={2}>جمع دریافت‌های غیرنسیه</td>
                                <td className="rp-num">
                                    {money(report.payment_summary.total_received)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </section>
            </div>

            <div className="rp-grid-2" style={{ gridTemplateColumns: '0.85fr 1.15fr' }}>
                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">خلاصه فروش و نسیه</span>
                    </div>
                    <SummaryTable rows={salesCreditRows} />
                </section>

                <section className="rp-section">
                    <div className="rp-section-header">
                        <span className="rp-section-title">محاسبه صندوق</span>
                        <span className="rp-section-subtitle">
                            بر اساس مبلغ ترازو، کسورات و اضافات
                        </span>
                    </div>
                    <SummaryTable rows={scaleRows} />
                </section>
            </div>

            <section className="rp-section">
                <div className="rp-section-header">
                    <span className="rp-section-title">تطبیق صندوق</span>
                    <span className="rp-section-subtitle">
                        مقایسه موجودی مورد انتظار با موجودی شمارش‌شده
                    </span>
                </div>
                <div className="rp-cash-grid">
                    <div className="rp-cash-item">
                        <div className="rp-cash-label">موجودی اولیه شیفت</div>
                        <div className="rp-cash-value">
                            {money(report.cash_reconciliation.opening_cash)}
                        </div>
                    </div>
                    <div className="rp-cash-item">
                        <div className="rp-cash-label">
                            دریافت نقدی (فروش، تسویه نسیه و انعام)
                        </div>
                        <div className="rp-cash-value">
                            {money(report.cash_reconciliation.cash_received)}
                        </div>
                    </div>
                    <div className="rp-cash-item">
                        <div className="rp-cash-label">هزینه‌های نقدی</div>
                        <div className="rp-cash-value">
                            {money(report.cash_reconciliation.cash_expenses)}
                        </div>
                    </div>
                    <div className="rp-cash-item rp-highlight">
                        <div className="rp-cash-label">موجودی مورد انتظار</div>
                        <div className="rp-cash-value">
                            {money(report.cash_reconciliation.expected_cash)}
                        </div>
                    </div>
                    <div className="rp-cash-item">
                        <div className="rp-cash-label">موجودی شمارش‌شده</div>
                        <div className="rp-cash-value">
                            {report.cash_reconciliation.actual_cash !== null
                                ? money(report.cash_reconciliation.actual_cash)
                                : 'ثبت نشده'}
                        </div>
                    </div>
                    <div className={`rp-cash-item ${differenceTone}`}>
                        <div className="rp-cash-label">کسری / اضافی</div>
                        <div className="rp-cash-value">{differenceText}</div>
                    </div>
                </div>
            </section>

            <footer className="rp-footer">
                <div className="rp-notes">
                    <div className="rp-box-title">توضیحات</div>
                    <div className="rp-notes-content">{report.notes ?? ''}</div>
                </div>
                <div className="rp-signatures">
                    <div className="rp-box-title">امضاها</div>
                    <div className="rp-sign-line">امضای صندوق‌دار</div>
                    <div className="rp-sign-line">امضای مدیر</div>
                </div>
            </footer>
        </div>
    )
}
