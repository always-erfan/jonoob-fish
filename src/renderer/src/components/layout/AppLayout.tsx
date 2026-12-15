import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'

export function AppLayout() {
    const location = useLocation()
    const isPOS = location.pathname === '/pos'
    return (
        <div className="app-shell flex h-screen min-h-0 overflow-hidden">
            <Sidebar />
            <div className="app-main flex min-w-0 flex-1 flex-col overflow-hidden">
                {!isPOS && <Header />}
                <main className={isPOS ? 'flex-1 min-h-0 overflow-hidden p-3 md:p-4' : 'flex-1 overflow-y-auto p-4 md:p-6'}>
                    <Outlet />
                </main>
            </div>
        </div>
    )
}
