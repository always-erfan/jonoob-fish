export function PrintTableHeader() {
    return (
        <>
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
        </>
    )
}
