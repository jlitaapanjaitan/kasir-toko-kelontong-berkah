import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import { RequireAdmin, RequireAuth } from './components/RouteGuards.jsx';
import {
  BoxIcon,
  HistoryIcon,
  RegisterIcon,
  ReportIcon,
} from './components/Icons.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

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
          <Route
            path="/kasir"
            element={
              <PlaceholderPage
                title="Kasir"
                description="Tempat memilih produk aktif, mengelola keranjang, dan memproses pembayaran tunai."
                icon={RegisterIcon}
              />
            }
          />
          <Route
            path="/riwayat"
            element={
              <PlaceholderPage
                title="Riwayat"
                description="Daftar seluruh transaksi toko urut terbaru di atas beserta detail item dan pembayaran."
                icon={HistoryIcon}
              />
            }
          />
          <Route
            path="/produk"
            element={
              <RequireAdmin title="Produk & Stok">
                <PlaceholderPage
                  title="Produk & Stok"
                  description="Kelola daftar produk, harga jual rupiah bulat, stok langsung, dan status aktif atau nonaktif."
                  icon={BoxIcon}
                />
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
