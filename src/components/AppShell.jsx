import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BoxIcon,
  HistoryIcon,
  LogoutIcon,
  RegisterIcon,
  ReportIcon,
  StoreIcon,
} from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/kasir', label: 'Kasir', icon: RegisterIcon, roles: ['admin', 'kasir'] },
  { to: '/riwayat', label: 'Riwayat', icon: HistoryIcon, roles: ['admin', 'kasir'] },
  { to: '/produk', label: 'Produk', icon: BoxIcon, roles: ['admin'] },
  { to: '/laporan', label: 'Laporan', icon: ReportIcon, roles: ['admin'] },
];

export default function AppShell({ previewRole, onChangePreviewRole }) {
  const navigate = useNavigate();
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(previewRole));
  const roleLabel = previewRole === 'admin' ? 'Admin' : 'Kasir';

  function handleLogout() {
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <a href="#konten-utama" className="skip-link">
        Lewati ke konten utama
      </a>

      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to="/kasir" className="brand" aria-label="Beranda Toko Kelontong Berkah">
            <span className="brand-mark">
              <StoreIcon size={19} />
            </span>
            <span className="brand-name">Toko Kelontong Berkah</span>
          </NavLink>

          <nav className="desktop-nav" aria-label="Navigasi utama">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' is-active' : ''}`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="header-actions">
            <span
              className={`badge ${
                previewRole === 'admin' ? 'badge-accent' : 'badge-neutral'
              }`}
              aria-label={`Peran aktif: ${roleLabel}`}
            >
              {roleLabel}
            </span>
            <button
              type="button"
              className="btn btn-secondary logout-btn"
              onClick={handleLogout}
              aria-label="Keluar ke halaman login"
            >
              <LogoutIcon size={18} />
              <span className="hide-mobile">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* PRATINJAU SEMENTARA: pemilih peran ini hanya untuk melihat menu Admin/Kasir
          sebelum Auth Supabase terhubung, dan akan dihapus saat Auth aktif. */}
      <div className="preview-banner" role="region" aria-label="Pengaturan pratinjau sementara">
        <div className="preview-banner-inner">
          <p className="preview-banner-text">
            <strong>Pratinjau sementara:</strong> pilih tampilan peran untuk menguji navigasi
            (belum terhubung Auth Supabase).
          </p>
          <div className="role-switch" role="group" aria-label="Pilih peran pratinjau">
            <button
              type="button"
              className={`role-switch-btn${previewRole === 'admin' ? ' is-active' : ''}`}
              aria-pressed={previewRole === 'admin'}
              onClick={() => onChangePreviewRole('admin')}
            >
              Admin
            </button>
            <button
              type="button"
              className={`role-switch-btn${previewRole === 'kasir' ? ' is-active' : ''}`}
              aria-pressed={previewRole === 'kasir'}
              onClick={() => onChangePreviewRole('kasir')}
            >
              Kasir
            </button>
          </div>
        </div>
      </div>

      <main id="konten-utama" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Navigasi bawah">
        <ul className="bottom-nav-list">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `bottom-nav-link${isActive ? ' is-active' : ''}`
                  }
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
