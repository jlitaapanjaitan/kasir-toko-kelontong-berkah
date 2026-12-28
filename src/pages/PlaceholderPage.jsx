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
        <h2 className="empty-state-title">Halaman {title} belum dibuat</h2>
        <p className="empty-state-text">
          Tahap pertama hanya menyiapkan struktur proyek, navigasi responsif sesuai peran,
          dan tampilan halaman login.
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
          Di tahap berikutnya, pembatasan ini juga akan ditegakkan di server melalui
          Supabase RLS dan fungsi database.
        </p>
        <Link to="/kasir" className="btn btn-primary">
          Kembali ke Kasir
        </Link>
      </div>
    </section>
  );
}
