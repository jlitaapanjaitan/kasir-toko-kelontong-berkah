import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { formatRupiah, formatWibDate } from '../lib/format.js';
import {
  AlertIcon,
  RefreshIcon,
  ReportIcon,
} from '../components/Icons.jsx';

function getFriendlyReportError(error) {
  const code = error?.code || '';
  const message = (error?.message || '').toLowerCase();

  if (code === '42501' || message.includes('akses ditolak') || message.includes('permission denied')) {
    return 'Akses ditolak. Laporan Hari Ini hanya dapat diakses oleh akun Admin.';
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
  }
  return 'Gagal memuat Laporan Hari Ini dari server.';
}

export default function ReportPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const fetchTodayReport = useCallback(async () => {
    if (!supabase) {
      setLoadError('Konfigurasi Supabase belum tersedia.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase.rpc('get_today_report');

    if (error) {
      setReport(null);
      setLoadError(getFriendlyReportError(error));
      setLoading(false);
      return;
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      setReport(null);
      setLoadError('Data laporan hari ini tidak tersedia.');
      setLoading(false);
      return;
    }

    setReport({
      tanggal_wib: row.tanggal_wib,
      jumlah_transaksi: Number(row.jumlah_transaksi ?? 0),
      total_omzet: Number(row.total_omzet ?? 0),
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTodayReport();
  }, [fetchTodayReport]);

  const hasSales = Boolean(report && report.jumlah_transaksi > 0);

  return (
    <section className="page-card" aria-labelledby="judul-laporan">
      <header className="page-header-row">
        <div className="page-header">
          <h1 id="judul-laporan" className="page-title">
            Laporan Hari Ini
          </h1>
          <p className="page-description">
            Ringkasan jumlah transaksi dan total penjualan hari ini mengikuti zona waktu
            WIB (Asia/Jakarta).
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-compact page-header-cta"
          onClick={fetchTodayReport}
          disabled={loading}
          aria-label="Muat ulang laporan hari ini"
        >
          <RefreshIcon size={16} />
          <span>Muat ulang</span>
        </button>
      </header>

      {/* State: Loading */}
      {loading && (
        <div className="empty-state" role="status" aria-live="polite">
          <div className="auth-spinner" aria-hidden="true" />
          <p className="empty-state-title">Memuat…</p>
          <p className="empty-state-text">Mengambil ringkasan penjualan hari ini.</p>
        </div>
      )}

      {/* State: Error */}
      {!loading && loadError && (
        <div className="empty-state report-error-state" role="alert">
          <div className="empty-state-icon report-error-icon">
            <AlertIcon size={22} />
          </div>
          <h2 className="empty-state-title">Gagal memuat</h2>
          <p className="empty-state-text">{loadError}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={fetchTodayReport}
          >
            <RefreshIcon size={16} />
            <span>Coba lagi</span>
          </button>
        </div>
      )}

      {/* Data Laporan */}
      {!loading && !loadError && report && (
        <div className="report-content">
          <div className="report-date-bar">
            <span className="report-date-label">Tanggal (WIB)</span>
            <span className="report-date-value">
              {formatWibDate(report.tanggal_wib)} WIB
            </span>
          </div>

          <div className="report-grid">
            <article className="report-stat-card" aria-label="Jumlah Transaksi Hari Ini">
              <p className="report-stat-label">Jumlah Transaksi</p>
              <p className="report-stat-value num-tabular">
                {report.jumlah_transaksi}
              </p>
              <p className="report-stat-meta">Transaksi selesai hari ini</p>
            </article>

            <article className="report-stat-card" aria-label="Total Penjualan Hari Ini">
              <p className="report-stat-label">Total Penjualan</p>
              <p className="report-stat-value money">
                {formatRupiah(report.total_omzet)}
              </p>
              <p className="report-stat-meta">Akumulasi pembayaran tunai (rupiah bulat)</p>
            </article>
          </div>

          {!hasSales && (
            <div className="empty-state report-empty-note" role="status">
              <div className="empty-state-icon">
                <ReportIcon size={22} />
              </div>
              <h2 className="empty-state-title">Belum ada penjualan hari ini</h2>
              <p className="empty-state-text">
                Transaksi tunai yang tersimpan hari ini (WIB) akan otomatis terhitung di
                laporan ini.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
