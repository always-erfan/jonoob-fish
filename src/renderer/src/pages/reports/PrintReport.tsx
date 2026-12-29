import type { ShiftReport } from 'src/shared/types'
import { formatJalali } from '@/libs/jalali'

const formatNumber = (value: number) =>
    new Intl.NumberFormat('fa-IR').format(Math.round(value))

const formatQuantity = (value: number) =>
    new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)

const unitLabel = (unit: string) => (unit === 'package' ? 'بسته' : 'عدد')

const persianDigits = (value: string | number) =>
    String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])

const signedOption = (value: number | null, zeroText = '۰') => {
    if (value === null || value === undefined) return ''
    if (Math.abs(value) < 0.5) return zeroText
    return value < 0
        ? `${formatNumber(Math.abs(value))} کسری`
        : `${formatNumber(value)} اضافی`
}

const shortDocumentNumber = (value: string) => {
    const match = value.match(/^(?:INV-\d+-)?(\d+)$/i)
    return persianDigits(match ? match[1] : value)
}

type LedgerLineProps = {
    label: string
    value?: string
    bold?: boolean
}

function LedgerLine({ label, value = '', bold }: LedgerLineProps) {
    return (
        <div className={`rd-ledger-line${bold ? ' rd-ledger-line-bold' : ''}`}>
            <span className="rd-ledger-label">{label}</span>
            <span className="rd-ledger-dots" />
            <span className="rd-ledger-value">{value}</span>
        </div>
    )
}

const CARD_ROW_LABELS = ['ملت', 'ملی', 'ملت اصغر', 'واریزی', 'کالابرگ', 'اصفهان کارت'] as const

type CardRowLabel = (typeof CARD_ROW_LABELS)[number]

function classifyBankCard(bankName: string, holderName?: string | null): CardRowLabel {
    const haystack = `${bankName} ${holderName ?? ''}`.toLowerCase()
    if (haystack.includes('اصفهان')) return 'اصفهان کارت'
    if (haystack.includes('کالا')) return 'کالابرگ'
    if (haystack.includes('اصغر')) return 'ملت اصغر'
    if (haystack.includes('ملی') || haystack.includes('melli')) return 'ملی'
    if (haystack.includes('ملت') || haystack.includes('mellat')) return 'ملت'
    return 'ملت'
}

export function PrintReport({
    report,
    printerName
}: {
    report: ShiftReport
    printerName?: string
}) {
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
    const nonWeightedTotal = nonWeightedItems.reduce(
        (sum, item) => sum + item.total_sales,
        0
    )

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

    const renderCreditRow = (index: number) => {
        const row = creditRows[index]
        if (!row) {
            return (
                <>
                    <td />
                    <td />
                    <td />
                    <td />
                </>
            )
        }
        return (
            <>
                <td className="rd-doc-cell">{shortDocumentNumber(row.invoice_number)}</td>
                <td className="rd-name-cell">{row.customer_name}</td>
                <td>{row.sale_type === 'normal' ? '✓' : '—'}</td>
                <td className="rd-amount-cell rd-sep-left">{formatNumber(row.credit_amount)}</td>
            </>
        )
    }

    const renderSettlementRow = (index: number) => {
        const row = settlementRows[index]
        if (!row) {
            return (
                <>
                    <td />
                    <td colSpan={3} />
                    <td />
                </>
            )
        }
        const documentNumber =
            row.source === 'check' || row.method === 'check'
                ? persianDigits(row.check_number ?? String(row.payment_id))
                : persianDigits(row.payment_id)
        return (
            <>
                <td className="rd-doc-cell">{documentNumber}</td>
                <td colSpan={3} className="rd-name-cell">
                    {row.customer_name}
                </td>
                <td className="rd-amount-cell rd-sep-left">{formatNumber(row.amount)}</td>
            </>
        )
    }

    const renderExpenseArea = (index: number) => {
        if (index <= 5) {
            const expense = expenseRows[index]
            return (
                <>
                    <td colSpan={2} className="rd-name-cell">
                        {expense ? expense.description : ''}
                    </td>
                    <td className="rd-amount-cell">
                        {expense ? formatNumber(expense.amount) : ''}
                    </td>
                </>
            )
        }

        if (index === 6) {
            return (
                <td colSpan={3} className="rd-card-reader-title">
                    کارت خوان
                </td>
            )
        }

        const label = CARD_ROW_LABELS[index - 7]
        const value = label ? cardTotals[label] : 0
        return (
            <>
                <td
                    className={`rd-card-label${
                        label === 'واریزی' || label === 'کالابرگ' || label === 'اصفهان کارت'
                            ? ' rd-card-label-small'
                            : ''
                    }`}
                >
                    {label}
                </td>
                <td colSpan={2} className="rd-amount-cell">
                    {formatNumber(value)}
                </td>
            </>
        )
    }

    return (
        <div className="report-daily hidden print:block" dir="rtl">
            <style>{`
                .report-daily {
                    color: #000000;
                    font-family: IRANSansX, sans-serif;
                    font-size: 8pt;
                    line-height: 1.15;
                }
                .report-daily * { box-sizing: border-box; }
                .report-daily .rd-sheet {
                    width: 210mm;
                    min-height: 297mm;
                    padding: 10mm 8mm 5mm 10mm;
                    background: #ffffff;
                }
                .report-daily .rd-header {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 2mm;
                    margin-top: 4mm;
                    margin-bottom: 1.4mm;
                    padding: 0 1mm;
                    white-space: nowrap;
                }
                .report-daily .rd-header-meta {
                    display: flex;
                    align-items: center;
                    gap: 1.2mm;
                    font-size: 10.5pt;
                    font-weight: 500;
                }
                .report-daily .rd-header-value {
                    display: inline-block;
                    min-width: 12mm;
                    padding: 0 1mm 0.4mm;
                    border-bottom: 0.5pt dotted #000000;
                    text-align: center;
                    line-height: 1.1;
                }
                .report-daily .rd-header-date { min-width: 23mm; }
                .report-daily .rd-header-shift { min-width: 22mm; }
                .report-daily .rd-checkbox {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 3.2mm;
                    height: 3.2mm;
                    margin: 0 0.6mm;
                    border: 0.8pt solid #000000;
                    font-size: 8pt;
                    font-weight: 700;
                    line-height: 1;
                    vertical-align: middle;
                }
                .report-daily .rd-brand {
                    flex-shrink: 0;
                    font-size: 14.5pt;
                    font-weight: 800;
                    line-height: 1.1;
                    text-decoration: underline;
                    text-underline-offset: 1.4mm;
                    text-decoration-thickness: 1pt;
                    letter-spacing: -0.02em;
                }
                .report-daily .rd-table {
                    width: 100%;
                    border-collapse: collapse;
                    table-layout: fixed;
                    border: 1.5pt solid #000000;
                    color: #000000;
                }
                .report-daily .rd-table th,
                .report-daily .rd-table td {
                    border: 0.5pt solid #000000;
                    padding: 0 0.6mm;
                    text-align: center;
                    vertical-align: middle;
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                }
                .report-daily .rd-section-title {
                    font-size: 10pt;
                    font-weight: 700;
                }
                .report-daily .rd-column-title {
                    font-size: 8.5pt;
                    font-weight: 500;
                }
                .report-daily .rd-doc-cell { font-size: 7pt; }
                .report-daily .rd-name-cell {
                    font-size: 7.5pt;
                    padding: 0 0.8mm !important;
                }
                .report-daily .rd-amount-cell {
                    font-size: 7.5pt;
                    font-variant-numeric: tabular-nums;
                }
                .report-daily .rd-sep-left {
                    border-left: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-header-row th {
                    border-bottom: 1pt solid #000000;
                }
                .report-daily .rd-subheader-row th {
                    border-bottom: 1.5pt solid #000000;
                }
                .report-daily .rd-expense-last > td:nth-child(n + 8) {
                    border-bottom: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-data-last > td:nth-child(n + 5) {
                    border-bottom: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-c6strip {
                    border-left: 1.5pt solid #000000 !important;
                    border-right: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-c6strip-top {
                    border-top: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-nonweighted-box {
                    padding: 1.2mm 1.5mm !important;
                    vertical-align: top !important;
                    text-align: right !important;
                    white-space: normal !important;
                    overflow: visible !important;
                    text-overflow: clip !important;
                }
                .report-daily .rd-nonweighted-title {
                    margin-bottom: 0.7mm;
                    padding-bottom: 0.7mm;
                    border-bottom: 0.75pt solid #000000;
                    font-size: 8.5pt;
                    font-weight: 700;
                    text-align: center;
                }
                .report-daily .rd-nw-table {
                    width: 100%;
                    border-collapse: collapse;
                    table-layout: fixed;
                    font-size: 7.5pt;
                    line-height: 1.3;
                }
                .report-daily .rd-nw-table th,
                .report-daily .rd-nw-table td {
                    border: 0 !important;
                    padding: 0.4mm 0.6mm !important;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    vertical-align: middle;
                }
                .report-daily .rd-nw-table thead th {
                    border-bottom: 0.5pt solid #000000 !important;
                    font-weight: 600;
                }
                .report-daily .rd-nw-table tbody tr + tr td {
                    border-top: 0.35pt dotted #777777 !important;
                }
                .report-daily .rd-nw-table tfoot td {
                    border-top: 0.75pt solid #000000 !important;
                    padding-top: 0.8mm !important;
                    font-weight: 700;
                }
                .report-daily .rd-nw-name {
                    text-align: right !important;
                }
                .report-daily .rd-nw-qty {
                    text-align: center !important;
                }
                .report-daily .rd-nw-amount {
                    text-align: left !important;
                    font-variant-numeric: tabular-nums;
                }
                .report-daily .rd-nw-empty {
                    color: #555555;
                    text-align: center !important;
                }
                .report-daily .rd-ledger-thick {
                    border-top: 1.5pt solid #000000 !important;
                    border-bottom: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-ledger-split {
                    border-left: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-ledger-bottom {
                    border-bottom: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-ledger-top {
                    border-top: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-card-reader-title {
                    font-size: 9.5pt;
                    font-weight: 500;
                    border-top: 1.5pt solid #000000 !important;
                    border-bottom: 1.5pt solid #000000 !important;
                }
                .report-daily .rd-card-label {
                    font-size: 8pt;
                    font-weight: 500;
                }
                .report-daily .rd-card-label-small {
                    font-size: 7pt;
                    font-weight: 700;
                }
                .report-daily .rd-ledger {
                    padding: 0 1.2mm !important;
                    text-align: right !important;
                }
                .report-daily .rd-ledger-line {
                    display: flex;
                    align-items: center;
                    gap: 1mm;
                    width: 100%;
                    min-width: 0;
                    font-size: 8.5pt;
                    font-weight: 500;
                    line-height: 1.1;
                }
                .report-daily .rd-ledger-line-bold { font-weight: 700; }
                .report-daily .rd-ledger-label {
                    flex-shrink: 0;
                    white-space: nowrap;
                }
                .report-daily .rd-ledger-dots {
                    flex: 1 1 auto;
                    min-width: 3mm;
                    margin-top: 1.2mm;
                    border-bottom: 0.5pt dotted #000000;
                }
                .report-daily .rd-ledger-value {
                    flex-shrink: 0;
                    white-space: nowrap;
                    font-variant-numeric: tabular-nums;
                    font-weight: 600;
                }
                .report-daily .rd-final-cell {
                    padding: 0.8mm 1.2mm !important;
                    text-align: right !important;
                }
                .report-daily .rd-final-lines {
                    display: flex;
                    flex-direction: column;
                    justify-content: space-around;
                    gap: 1.4mm;
                    width: 100%;
                    height: 100%;
                    min-height: 14mm;
                }
                .report-daily .rd-r401 { height: 7.07mm; }
                .report-daily .rd-r399 { height: 7.04mm; }
                .report-daily .rd-r454 { height: 8.01mm; }
                .report-daily .rd-r330 { height: 5.82mm; }
                .report-daily .rd-r450 { height: 7.94mm; }
                .report-daily .rd-r646 { height: 11.39mm; }
                .report-daily .rd-r402 { height: 7.09mm; }
                .report-daily .rd-r600 { height: 10.58mm; }
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 0;
                    }
                    html,
                    body,
                    #root {
                        height: auto !important;
                        min-height: 0 !important;
                        margin: 0 !important;
                        padding: 0 !important;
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
                        margin: 0 !important;
                    }
                    .report-daily {
                        display: block !important;
                        margin: 0 !important;
                    }
                    .report-daily ~ * {
                        display: none !important;
                    }
                }
            `}</style>

            <div className="rd-sheet">
                <div className="rd-header">
                    <div className="rd-header-meta">
                        <span>روز</span>
                        <span className="rd-header-value">{weekday}</span>
                        <span>تاریخ</span>
                        <span className="rd-header-value rd-header-date">{jalaliDate}</span>
                        <span>صبح</span>
                        <span className="rd-checkbox">{isMorning ? '✓' : ''}</span>
                        <span>بعداز ظهر</span>
                        <span className="rd-checkbox">{!isMorning ? '✓' : ''}</span>
                        <span>شیفت:</span>
                        <span className="rd-header-value rd-header-shift">
                            {printerName?.trim() || report.user_name || shiftTitle}
                        </span>
                    </div>
                    <div className="rd-brand">ماهی و میگو تازه جنوب</div>
                </div>

                <table className="rd-table">
                    <colgroup>
                        <col style={{ width: '4.938%' }} />
                        <col style={{ width: '14.580%' }} />
                        <col style={{ width: '5.100%' }} />
                        <col style={{ width: '11.661%' }} />
                        <col style={{ width: '5.479%' }} />
                        <col style={{ width: '2.037%' }} />
                        <col style={{ width: '2.442%' }} />
                        <col style={{ width: '10.120%' }} />
                        <col style={{ width: '14.563%' }} />
                        <col style={{ width: '7.984%' }} />
                        <col style={{ width: '10.679%' }} />
                        <col style={{ width: '10.417%' }} />
                    </colgroup>
                    <tbody>
                        <tr className="rd-r401 rd-header-row">
                            <th colSpan={4} className="rd-section-title rd-sep-left">
                                نسیه ها
                            </th>
                            <th colSpan={5} className="rd-section-title rd-sep-left">
                                آورده ها
                            </th>
                            <th colSpan={3} rowSpan={2} className="rd-section-title">
                                هزینه
                            </th>
                        </tr>
                        <tr className="rd-r399 rd-subheader-row">
                            <th className="rd-column-title">سند</th>
                            <th className="rd-column-title">نام</th>
                            <th className="rd-column-title">چاپ</th>
                            <th className="rd-column-title rd-sep-left">مبلغ</th>
                            <th className="rd-column-title">سند</th>
                            <th colSpan={3} className="rd-column-title">
                                نام
                            </th>
                            <th className="rd-column-title rd-sep-left">مبلغ</th>
                        </tr>

                        {Array.from({ length: 13 }, (_, index) => {
                            const heightClass =
                                index <= 10
                                    ? 'rd-r454'
                                    : index === 11
                                      ? 'rd-r330'
                                      : 'rd-r450'
                            const rowClass = [
                                heightClass,
                                index === 5 ? 'rd-expense-last' : '',
                                index === 12 ? 'rd-data-last' : ''
                            ]
                                .filter(Boolean)
                                .join(' ')
                            return (
                                <tr key={`data-${index}`} className={rowClass}>
                                    {renderCreditRow(index)}
                                    {renderSettlementRow(index)}
                                    {renderExpenseArea(index)}
                                </tr>
                            )
                        })}

                        <tr className="rd-r454">
                            <td colSpan={6} rowSpan={15} className="rd-nonweighted-box">
                                <div className="rd-nonweighted-title">اجناس بدون وزن</div>
                                <table className="rd-nw-table">
                                    <colgroup>
                                        <col style={{ width: '52%' }} />
                                        <col style={{ width: '16%' }} />
                                        <col style={{ width: '32%' }} />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th className="rd-nw-name">نام کالا</th>
                                            <th className="rd-nw-qty">تعداد</th>
                                            <th className="rd-nw-amount">مبلغ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {nonWeightedItems.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="rd-nw-empty">
                                                    موردی ثبت نشده
                                                </td>
                                            </tr>
                                        ) : (
                                            nonWeightedItems.map((item) => (
                                                <tr key={item.product_id}>
                                                    <td className="rd-nw-name">
                                                        {item.product_name}
                                                    </td>
                                                    <td className="rd-nw-qty">
                                                        {formatQuantity(item.total_quantity)}{' '}
                                                        {unitLabel(item.unit)}
                                                    </td>
                                                    <td className="rd-nw-amount">
                                                        {formatNumber(item.total_sales)}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td colSpan={2} className="rd-nw-name">
                                                جمع
                                            </td>
                                            <td className="rd-nw-amount">
                                                {formatNumber(nonWeightedTotal)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </td>
                            <td rowSpan={13} className="rd-c6strip rd-c6strip-top" />
                            <td colSpan={5} className="rd-ledger rd-ledger-thick">
                                <LedgerLine label="وجه نقد" value={formatNumber(cashReceived)} />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={2} className="rd-ledger rd-ledger-thick rd-ledger-split">
                                <LedgerLine label="چک" value={formatNumber(generalCheckTotal)} />
                            </td>
                            <td colSpan={3} className="rd-ledger rd-ledger-thick">
                                <LedgerLine
                                    label="اصغر تقی پور"
                                    value={formatNumber(checkSettledAsghar)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger rd-ledger-thick">
                                <LedgerLine
                                    label="پرینت ترازو"
                                    value={formatNumber(sb.total_scale_amount)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine label="کارت خوان" value={formatNumber(cardReaderTotal)} />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="برگشتی"
                                    value={formatNumber(deductions.voided_invoices)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine label="هزینه" value={formatNumber(displayExpenses)} />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="نسیه چاپ شده"
                                    value={formatNumber(deductions.credit_sales)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="تخفیف"
                                    value={formatNumber(deductions.discounts)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r646">
                            <td colSpan={5} className="rd-ledger rd-ledger-bottom">
                                <LedgerLine label="بن" value={formatNumber(0)} />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger rd-ledger-thick">
                                <LedgerLine
                                    label="جمع"
                                    value={formatNumber(sb.total_deductions)}
                                    bold
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="فروش متفرقه"
                                    value={formatNumber(displayMiscSales)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="وصول مطالبات"
                                    value={formatNumber(additions.settlements)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r454">
                            <td colSpan={5} className="rd-ledger">
                                <LedgerLine
                                    label="فروش بدون پرینت"
                                    value={formatNumber(additions.non_printed_sales)}
                                />
                            </td>
                        </tr>
                        <tr className="rd-r402">
                            <td rowSpan={2} className="rd-c6strip" />
                            <td colSpan={5} rowSpan={2} className="rd-final-cell rd-ledger-top">
                                <div className="rd-final-lines">
                                    <LedgerLine
                                        label="دریافتی از صندوقدار"
                                        value={formatNumber(sb.cash_from_cashier)}
                                        bold
                                    />
                                    <LedgerLine
                                        label="کسرو اضافات"
                                        value={signedOption(difference)}
                                        bold
                                    />
                                </div>
                            </td>
                        </tr>
                        <tr className="rd-r600" />
                    </tbody>
                </table>
            </div>
        </div>
    )
}
