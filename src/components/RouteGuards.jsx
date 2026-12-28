import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AlertIcon, LockIcon, StoreIcon } from './Icons.jsx';
import { RestrictedPage } from '../pages/PlaceholderPage.jsx';

export function AuthLoadingScreen() {
  return (
    <main className="login-page" aria-busy="true" aria-live="polite">
      <section className="login-card auth-loading-card">
        <span className="brand-mark">
          <StoreIcon size={20} />
        </span>
        <div className="auth-spinner" aria-hidden="true" />
        <p className="auth-loading-text">Memeriksa sesi masuk...</p>
      </section>
    </main>
  );
}

export function RequireAuth({ children }) {
  const { session, profile, loading, profileError, signOut, refreshProfile } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!profile) {
    return (
      <main className="login-page">
        <section className="login-card" aria-labelledby="judul-profil-belum-ada">
          <div className="login-header">
            <div className="empty-state-icon">
              <LockIcon size={22} />
            </div>
            <h1 id="judul-profil-belum-ada" className="login-title">
              Profil akun belum siap
            </h1>
            <p className="login-subtitle">
              Login berhasil, tetapi data peran akun ini belum ditemukan di sistem.
            </p>
          </div>

          {profileError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
              <span className="alert-icon">
                <AlertIcon size={18} />
              </span>
              <span>{profileError}</span>
            </div>
          )}

          <div className="stack-actions">
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={refreshProfile}
            >
              Muat ulang profil
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={signOut}
            >
              Keluar
            </button>
          </div>
        </section>
      </main>
    );
  }

  return children;
}

export function RequireAdmin({ title, children }) {
  const { profile } = useAuth();

  if (profile?.role !== 'admin') {
    return <RestrictedPage title={title} />;
  }

  return children;
}
