import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  StoreIcon,
} from '../components/Icons.jsx';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setFeedback({
        type: 'error',
        message: 'Isi email dan kata sandi terlebih dahulu.',
      });
      return;
    }

    setFeedback({
      type: 'info',
      message:
        'Halaman ini masih tampilan tahap pertama dan belum terhubung ke Supabase Auth.',
    });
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
          {feedback && (
            <div
              className={`alert ${
                feedback.type === 'error' ? 'alert-error' : 'alert-info'
              }`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              <span className="alert-icon">
                {feedback.type === 'error' ? (
                  <AlertIcon size={18} />
                ) : (
                  <InfoIcon size={18} />
                )}
              </span>
              <span>{feedback.message}</span>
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
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block">
            Masuk
          </button>
        </form>

        {/* PRATINJAU SEMENTARA: dihapus saat Auth Supabase terhubung */}
        <div className="login-preview-box">
          <p className="login-preview-note">
            Tahap pertama belum terhubung ke database. Gunakan tautan berikut untuk melihat
            layout dan navigasi sementara.
          </p>
          <Link to="/kasir" className="login-preview-link">
            <span>Pratinjau Layout</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      </section>

      <p className="login-footer">POS Toko Kelontong Berkah · Tampilan MVP Tahap 1</p>
    </main>
  );
}
