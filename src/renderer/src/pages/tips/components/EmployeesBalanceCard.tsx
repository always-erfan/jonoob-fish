import { CheckCircle2, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatNumber, formatPrice } from '@/libs/format'
import type { TipEmployeeBalance } from 'src/shared/types'
import { useTips } from '../context/TipsContext'

interface EmployeesBalanceCardProps {
    onSettle: (employee: TipEmployeeBalance) => void
}

export function EmployeesBalanceCard({ onSettle }: EmployeesBalanceCardProps) {
    const { currentShift, overview, isLoading } = useTips()
    const employees = overview?.employees ?? []

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <User className="h-5 w-5" />
                    مانده انعام کارکنان
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="data-table-shell">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>نام کارمند</TableHead>
                                <TableHead>جمع انعام</TableHead>
                                <TableHead>پرداخت‌شده</TableHead>
                                <TableHead>مانده قابل پرداخت</TableHead>
                                <TableHead>تعداد پرداخت‌نشده</TableHead>
                                <TableHead>قدیمی‌ترین مورد</TableHead>
                                <TableHead>عملیات</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        در حال بارگذاری...
                                    </TableCell>
                                </TableRow>
                            ) : employees.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        بدهی انعام پرداخت‌نشده‌ای وجود ندارد
                                    </TableCell>
                                </TableRow>
                            ) : (
                                employees.map((employee) => (
                                    <EmployeeBalanceRow
                                        key={employee.employee_name}
                                        employee={employee}
                                        canSettle={Boolean(currentShift)}
                                        onSettle={onSettle}
                                    />
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}

interface EmployeeBalanceRowProps {
    employee: TipEmployeeBalance
    canSettle: boolean
    onSettle: (employee: TipEmployeeBalance) => void
}

function EmployeeBalanceRow({ employee, canSettle, onSettle }: EmployeeBalanceRowProps) {
    return (
        <TableRow>
            <TableCell className="font-medium">{employee.employee_name}</TableCell>
            <TableCell>{formatPrice(employee.total_amount)}</TableCell>
            <TableCell>{formatPrice(employee.paid_amount)}</TableCell>
            <TableCell className="font-bold text-destructive">
                {formatPrice(employee.remaining_amount)} تومان
            </TableCell>
            <TableCell>{formatNumber(employee.unpaid_count)}</TableCell>
            <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(employee.oldest_created_at)}
            </TableCell>
            <TableCell>
                <Button
                    size="sm"
                    variant="outline"
                    disabled={!canSettle}
                    onClick={() => onSettle(employee)}
                >
                    <CheckCircle2 className="ml-1.5 h-4 w-4" />
                    پرداخت انعام
                </Button>
            </TableCell>
        </TableRow>
    )
}
