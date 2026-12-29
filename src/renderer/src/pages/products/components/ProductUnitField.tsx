import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

interface ProductUnitFieldProps {
    value: string
    onChange: (value: string) => void
}

export function ProductUnitField({ value, onChange }: ProductUnitFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor="unit">واحد</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="kg">کیلوگرم</SelectItem>
                    <SelectItem value="gram">گرم</SelectItem>
                    <SelectItem value="piece">عدد</SelectItem>
                    <SelectItem value="package">بسته</SelectItem>
                </SelectContent>
            </Select>
        </div>
    )
}
