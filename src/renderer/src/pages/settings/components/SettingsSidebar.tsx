import { DefaultValuesCard } from './DefaultValuesCard'
import { QuickGuideCard } from './QuickGuideCard'

interface SettingsSidebarProps {
    onReset: () => void
}

export function SettingsSidebar({ onReset }: SettingsSidebarProps) {
    return (
        <aside className="space-y-4">
            <QuickGuideCard />
            <DefaultValuesCard onReset={onReset} />
        </aside>
    )
}
