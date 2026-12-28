import { Link } from 'react-router-dom';
import { LockIcon } from '../components/Icons.jsx';

export default function PlaceholderPage({ title, description, icon: Icon }) {
  return (
    <section className="page-card" aria-labelledby="judul-halaman">
      <header className="page-header">
        <h1 id="judul-halaman" className="page-title">
          {title}
        </h1>
        <p className="page-description">{description}</p>
      </header>

      <div className="empty-state">
        <div className="empty-state-icon">
          <Icon size={22} />
        </div>
        <h2 className="empty-state-title">Fitur {title} siap dibangun</h2>
        <p className="empty-state-text">
          Autentikasi Supabase dan pembagian peran sudah terhubung. Konten halaman {title}
          akan dibuat pada tahap berikutnya.
        </p>
      </div>
    </section>
  );
}

export function RestrictedPage({ title }) {
  return (
    <section className="page-card" aria-labelledby="judul-akses-ditolak">
      <header className="page-header">
        <h1 id="judul-akses-ditolak" className="page-title">
          Akses dibatasi
        </h1>
        <p className="page-description">
          Halaman {title} hanya dapat diakses oleh akun Admin.
        </p>
      </header>

      <div className="empty-state">
        <div className="empty-state-icon">
          <LockIcon size={22} />
        </div>
        <h2 className="empty-state-title">Peran Kasir tidak memiliki izin</h2>
        <p className="empty-state-text">
          Pembatasan akses ini ditegakkan di tampilan aplikasi dan di server melalui
          Supabase RLS serta fungsi database.
        </p>
        <Link to="/kasir" className="btn btn-primary">
          Kembali ke Kasir
        </Link>
      </div>
    </section>
  );
}
