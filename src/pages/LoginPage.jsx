import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  AlertIcon,
  EyeIcon,
  EyeOffIcon,
  StoreIcon,
} from '../components/Icons.jsx';
import { AuthLoadingScreen } from '../components/RouteGuards.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { session, profile, loading, isConfigured, signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (session && profile) {
    return <Navigate to="/kasir" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setErrorMessage('Isi email dan kata sandi terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await signIn(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    navigate('/kasir', { replace: true });
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="judul-login">
        <div className="login-header">
          <div className="brand">
            <span className="brand-mark">
              <StoreIcon size={20} />
            </span>
            <span className="brand-name">Toko Kelontong Berkah</span>
          </div>
          <h1 id="judul-login" className="login-title">
            Masuk ke Aplikasi Kasir
          </h1>
          <p className="login-subtitle">
            Gunakan email dan kata sandi akun Admin atau Kasir yang telah terdaftar.
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {!isConfigured && (
            <div className="alert alert-warning" role="alert">
              <span className="alert-icon">
                <AlertIcon size={18} />
              </span>
              <span>
                Konfigurasi Supabase belum terbaca. Pastikan <code>.env.local</code> berisi{' '}
                <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code>, lalu
                muat ulang dev server.
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="alert alert-error" role="alert">
              <span className="alert-icon">
                <AlertIcon size={18} />
              </span>
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="nama@tokoberkah.id"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="password" className="field-label">
              Kata sandi
            </label>
            <div className="input-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="input input-has-action"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                disabled={submitting}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || !isConfigured}
          >
            {submitting ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </section>

      <p className="login-footer">POS Toko Kelontong Berkah</p>
    </main>
  );
}
