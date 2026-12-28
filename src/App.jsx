import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import { RequireAdmin, RequireAuth } from './components/RouteGuards.jsx';
import { ReportIcon } from './components/Icons.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import CashierPage from './pages/CashierPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/kasir" replace />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/kasir" element={<CashierPage />} />
          <Route path="/riwayat" element={<HistoryPage />} />
          <Route
            path="/produk"
            element={
              <RequireAdmin title="Produk & Stok">
                <ProductsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/laporan"
            element={
              <RequireAdmin title="Laporan Hari Ini">
                <PlaceholderPage
                  title="Laporan Hari Ini"
                  description="Ringkasan jumlah transaksi dan total omzet hari ini berdasarkan zona waktu WIB."
                  icon={ReportIcon}
                />
              </RequireAdmin>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}
