import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { POSPage } from '@/pages/pos/POSPage'
import { ProductsPage } from '@/pages/products/ProductsPage'
import { CategoriesPage } from '@/pages/categories/CategoriesPage'
import { CustomersPage } from '@/pages/customers/CustomersPage'
import { BankCardsPage } from '@/pages/bank-cards/BankCardsPage'
import { ShiftsPage } from '@/pages/shifts/ShiftsPage'
import { ExpensesPage } from '@/pages/expenses/ExpensesPage'
import { BackupPage } from '@/pages/backup/BackupPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import ReportsPage from './pages/reports/ReportsPage'
import { InvoicesPage } from './pages/invoices/InvoicesPage'
import { InvoiceDetailPage } from './pages/invoices/InvoiceDetailPage'
import { CustomerProfilePage } from './pages/customers/CustomerProfilePage'
import { ChecksPage } from './pages/checks/ChecksPage'
import { TipsPage } from './pages/tips/TipsPage'

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="pos" element={<POSPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="invoices/:id" element={<InvoiceDetailPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/:id" element={<CustomerProfilePage />} />
            <Route path="checks" element={<ChecksPage />} />
            <Route path="tips" element={<TipsPage />} />
            <Route path="bank-cards" element={<BankCardsPage />} />
            <Route path="shifts" element={<ShiftsPage />} />
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="backup" element={<BackupPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-left" richColors closeButton dir='rtl' className='font-sans!' />
    </ErrorBoundary>
  )
}

export default App