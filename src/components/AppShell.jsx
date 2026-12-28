import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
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

export default function AppShell() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const role = profile?.role;
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const roleLabel = role === 'admin' ? 'Admin' : 'Kasir';

  async function handleLogout() {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    navigate('/login', { replace: true });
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
                role === 'admin' ? 'badge-accent' : 'badge-neutral'
              }`}
              aria-label={`Peran aktif: ${roleLabel}`}
              title={profile?.nama || roleLabel}
            >
              {roleLabel}
            </span>
            <button
              type="button"
              className="btn btn-secondary logout-btn"
              onClick={handleLogout}
              disabled={signingOut}
              aria-label="Keluar ke halaman login"
            >
              <LogoutIcon size={18} />
              <span className="hide-mobile">{signingOut ? 'Keluar...' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </header>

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
