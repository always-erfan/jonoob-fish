interface PrintHeaderProps {
    weekday: string
    jalaliDate: string
    isMorning: boolean
    shiftTitle: string
    printerName?: string
    userName: string
}

export function PrintHeader({
    weekday,
    jalaliDate,
    isMorning,
    shiftTitle,
    printerName,
    userName
}: PrintHeaderProps) {
    return (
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
                    {printerName?.trim() || userName || shiftTitle}
                </span>
            </div>
            <div className="rd-brand">ماهی و میگو تازه جنوب</div>
        </div>
    )
}
