type LedgerLineProps = {
    label: string
    value?: string
    bold?: boolean
}

export function LedgerLine({ label, value = '', bold }: LedgerLineProps) {
    return (
        <div className={`rd-ledger-line${bold ? ' rd-ledger-line-bold' : ''}`}>
            <span className="rd-ledger-label">{label}</span>
            <span className="rd-ledger-dots" />
            <span className="rd-ledger-value">{value}</span>
        </div>
    )
}
