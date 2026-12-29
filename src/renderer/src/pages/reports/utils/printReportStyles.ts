export const PRINT_REPORT_STYLES = `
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
            `
