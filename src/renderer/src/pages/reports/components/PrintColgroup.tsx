const COLUMN_WIDTHS = [
    '4.938%',
    '14.580%',
    '5.100%',
    '11.661%',
    '5.479%',
    '2.037%',
    '2.442%',
    '10.120%',
    '14.563%',
    '7.984%',
    '10.679%',
    '10.417%'
]

export function PrintColgroup() {
    return (
        <colgroup>
            {COLUMN_WIDTHS.map((width) => (
                <col key={width} style={{ width }} />
            ))}
        </colgroup>
    )
}
