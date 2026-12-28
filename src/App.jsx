import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import {
  BoxIcon,
  HistoryIcon,
  RegisterIcon,
  ReportIcon,
} from './components/Icons.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage, { RestrictedPage } from './pages/PlaceholderPage.jsx';

export default function App() {
  // State pratinjau sementara untuk melihat navigasi Admin/Kasir;
  // akan diganti oleh sesi & profil Supabase Auth pada tahap berikutnya.
  const [previewRole, setPreviewRole] = useState('admin');

  const isAdmin = previewRole === 'admin';

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <AppShell
            previewRole={previewRole}
            onChangePreviewRole={setPreviewRole}
          />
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
            isAdmin ? (
              <PlaceholderPage
                title="Produk & Stok"
                description="Kelola daftar produk, harga jual rupiah bulat, stok langsung, dan status aktif atau nonaktif."
                icon={BoxIcon}
              />
            ) : (
              <RestrictedPage title="Produk & Stok" />
            )
          }
        />
        <Route
          path="/laporan"
          element={
            isAdmin ? (
              <PlaceholderPage
                title="Laporan Hari Ini"
                description="Ringkasan jumlah transaksi dan total omzet hari ini berdasarkan zona waktu WIB."
                icon={ReportIcon}
              />
            ) : (
              <RestrictedPage title="Laporan Hari Ini" />
            )
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
