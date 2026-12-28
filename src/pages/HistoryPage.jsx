import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatRupiah, formatWibDateTime } from '../lib/format.js';
import {
  buildTransactionsCsv,
  getWibDateStamp,
  triggerCsvDownload,
} from '../lib/csv.js';
import Modal from '../components/Modal.jsx';
import {
  AlertIcon,
  CheckCircleIcon,
  DownloadIcon,
  HistoryIcon,
  InfoIcon,
  RefreshIcon,
} from '../components/Icons.jsx';

function getFriendlyError(error, fallback) {
  const message = (error?.message || '').toLowerCase();
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
  }
  if (error?.code === '42501') {
    return 'Akses ditolak. Pastikan Anda masuk dengan akun Admin atau Kasir.';
  }
  return fallback;
}

export default function HistoryPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // State ekspor CSV (khusus Admin)
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState(null); // { type: 'success' | 'info' | 'error', message: string }
  const exportingRef = useRef(false);

  // State modal detail transaksi
  const [selectedTx, setSelectedTx] = useState(null);
  const [detailItems, setDetailItems] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const fetchTransactions = useCallback(async () => {
    if (!supabase) {
      setLoadError('Konfigurasi Supabase belum tersedia.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase
      .from('transactions')
      .select(
        'id, nomor_transaksi, total_item, total_harga, uang_diterima, kembalian, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError(
        getFriendlyError(error, 'Gagal memuat riwayat transaksi dari server.')
      );
      setLoading(false);
      return;
    }

    setTransactions(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const fetchDetailItems = useCallback(async (transactionId) => {
    if (!supabase || !transactionId) return;

    setDetailLoading(true);
    setDetailError('');
    setDetailItems([]);

    const { data, error } = await supabase
      .from('transaction_items')
      .select(
        'id, nama_produk_snapshot, satuan_snapshot, harga_jual_snapshot, qty, subtotal'
      )
      .eq('transaction_id', transactionId)
      .order('id', { ascending: true });

    if (error) {
      setDetailError(
        getFriendlyError(error, 'Gagal memuat rincian item transaksi.')
      );
      setDetailLoading(false);
      return;
    }

    setDetailItems(data ?? []);
    setDetailLoading(false);
  }, []);

  async function handleExportCsv() {
    if (!isAdmin || exportingRef.current) return;

    if (!supabase) {
      setExportNotice({
        type: 'error',
        message: 'Gagal mengekspor CSV: konfigurasi Supabase belum tersedia.',
      });
      return;
    }

    exportingRef.current = true;
    setExporting(true);
    setExportNotice(null);

    try {
      const { data: txRows, error: txError } = await supabase
        .from('transactions')
        .select(
          'id, nomor_transaksi, total_harga, uang_diterima, kembalian, created_at'
        )
        .order('created_at', { ascending: false });

      if (txError) {
        setExportNotice({
          type: 'error',
          message: getFriendlyError(
            txError,
            'Gagal mengekspor CSV. Tidak dapat membaca daftar transaksi.'
          ),
        });
        return;
      }

      if (!txRows || txRows.length === 0) {
        setExportNotice({
          type: 'info',
          message: 'Belum ada transaksi untuk diekspor.',
        });
        return;
      }

      const txIds = txRows.map((tx) => tx.id);
      const { data: itemRows, error: itemError } = await supabase
        .from('transaction_items')
        .select(
          'id, transaction_id, nama_produk_snapshot, satuan_snapshot, harga_jual_snapshot, qty, subtotal'
        )
        .in('transaction_id', txIds)
        .order('id', { ascending: true });

      if (itemError) {
        setExportNotice({
          type: 'error',
          message: getFriendlyError(
            itemError,
            'Gagal mengekspor CSV. Tidak dapat membaca rincian item transaksi.'
          ),
        });
        return;
      }

      const { csv, rowCount } = buildTransactionsCsv(txRows, itemRows ?? []);
      if (rowCount === 0) {
        setExportNotice({
          type: 'info',
          message: 'Belum ada item transaksi untuk diekspor.',
        });
        return;
      }

      const filename = `transaksi-tkb-${getWibDateStamp()}.csv`;
      triggerCsvDownload(csv, filename);
      setExportNotice({
        type: 'success',
        message: `Unduhan CSV dimulai: ${filename} (${rowCount} baris item).`,
      });
    } catch {
      setExportNotice({
        type: 'error',
        message: 'Gagal mengekspor CSV. Terjadi kendala di browser, silakan coba lagi.',
      });
    } finally {
      exportingRef.current = false;
      setExporting(false);
    }
  }

  function openDetail(tx) {
    setSelectedTx(tx);
    fetchDetailItems(tx.id);
  }

  function closeDetail() {
    setSelectedTx(null);
    setDetailItems([]);
    setDetailError('');
    setDetailLoading(false);
  }

  return (
    <section className="page-card" aria-labelledby="judul-riwayat">
      <header className="page-header-row">
        <div className="page-header">
          <h1 id="judul-riwayat" className="page-title">
            Riwayat Transaksi
          </h1>
          <p className="page-description">
            Seluruh transaksi toko urut terbaru di atas. Pilih salah satu transaksi untuk
            melihat rincian item dan pembayaran.
          </p>
        </div>

        <div className="history-header-actions">
          {isAdmin && (
            <button
              type="button"
              className="btn btn-primary btn-compact"
              onClick={handleExportCsv}
              disabled={loading || exporting}
              aria-label="Unduh riwayat transaksi dalam format CSV"
            >
              <DownloadIcon size={16} />
              <span>{exporting ? 'Menyiapkan…' : 'Unduh CSV'}</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-compact"
            onClick={fetchTransactions}
            disabled={loading || exporting}
            aria-label="Muat ulang riwayat transaksi"
          >
            <RefreshIcon size={16} />
            <span>Muat ulang</span>
          </button>
        </div>
      </header>

      {isAdmin && exportNotice && (
        <div
          className={`alert ${
            exportNotice.type === 'success'
              ? 'alert-success'
              : exportNotice.type === 'error'
              ? 'alert-error'
              : 'alert-info'
          } page-notice`}
          role={exportNotice.type === 'error' ? 'alert' : 'status'}
        >
          <span className="alert-icon">
            {exportNotice.type === 'success' ? (
              <CheckCircleIcon size={18} />
            ) : exportNotice.type === 'error' ? (
              <AlertIcon size={18} />
            ) : (
              <InfoIcon size={18} />
            )}
          </span>
          <span>{exportNotice.message}</span>
        </div>
      )}

      {/* State: Loading */}
      {loading && (
        <div className="empty-state" role="status" aria-live="polite">
          <div className="auth-spinner" aria-hidden="true" />
          <p className="empty-state-title">Memuat…</p>
          <p className="empty-state-text">Mengambil daftar transaksi dari database.</p>
        </div>
      )}

      {/* State: Error */}
      {!loading && loadError && (
        <div className="alert alert-error error-with-action" role="alert">
          <div className="error-with-action-body">
            <span className="alert-icon">
              <AlertIcon size={18} />
            </span>
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-compact"
            onClick={fetchTransactions}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* State: Kosong */}
      {!loading && !loadError && transactions.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <HistoryIcon size={22} />
          </div>
          <h2 className="empty-state-title">Belum ada transaksi</h2>
          <p className="empty-state-text">
            Transaksi tunai yang disimpan dari halaman Kasir akan muncul di sini.
          </p>
        </div>
      )}

      {/* Daftar transaksi: Tabel desktop (>= 1024px) */}
      {!loading && !loadError && transactions.length > 0 && (
        <>
          <div className="table-wrap desktop-only">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Nomor Transaksi</th>
                  <th scope="col">Waktu (WIB)</th>
                  <th scope="col" className="col-num">
                    Jumlah Item
                  </th>
                  <th scope="col" className="col-num">
                    Total
                  </th>
                  <th scope="col" className="col-actions">
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="history-row-clickable"
                    onClick={() => openDetail(tx)}
                  >
                    <td>
                      <span className="mono history-nomor">{tx.nomor_transaksi}</span>
                    </td>
                    <td className="num-tabular history-date">
                      {formatWibDateTime(tx.created_at)}
                    </td>
                    <td className="col-num num-tabular">{tx.total_item}</td>
                    <td className="col-num money history-total">
                      {formatRupiah(tx.total_harga)}
                    </td>
                    <td className="col-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-compact"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDetail(tx);
                        }}
                        aria-label={`Lihat detail transaksi ${tx.nomor_transaksi}`}
                      >
                        Lihat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Daftar transaksi: Kartu HP (< 1024px) */}
          <ul className="history-card-list mobile-only" aria-label="Daftar transaksi">
            {transactions.map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  className="history-card-btn"
                  onClick={() => openDetail(tx)}
                  aria-label={`Lihat detail transaksi ${tx.nomor_transaksi}, total ${formatRupiah(
                    tx.total_harga
                  )}`}
                >
                  <div className="history-card-top">
                    <span className="mono history-nomor">{tx.nomor_transaksi}</span>
                    <span className="history-card-total money">
                      {formatRupiah(tx.total_harga)}
                    </span>
                  </div>
                  <div className="history-card-bottom">
                    <span className="history-card-meta num-tabular">
                      {formatWibDateTime(tx.created_at)}
                    </span>
                    <span className="badge badge-neutral num-tabular">
                      {tx.total_item} item
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Modal Detail Transaksi */}
      <Modal
        open={Boolean(selectedTx)}
        title="Detail Transaksi"
        description={
          selectedTx
            ? 'Rincian menggunakan salinan nama, satuan, dan harga saat transaksi terjadi.'
            : ''
        }
        onClose={closeDetail}
      >
        {selectedTx && (
          <div className="history-detail">
            <div className="receipt-meta">
              <div className="receipt-meta-row">
                <span className="receipt-meta-label">Nomor transaksi</span>
                <span className="receipt-nomor mono">{selectedTx.nomor_transaksi}</span>
              </div>
              <div className="receipt-meta-row">
                <span className="receipt-meta-label">Waktu transaksi</span>
                <span className="num-tabular">
                  {formatWibDateTime(selectedTx.created_at)}
                </span>
              </div>
            </div>

            <div className="receipt-items-wrap">
              <h3 className="receipt-section-title">Rincian Item</h3>

              {detailLoading && (
                <div className="history-detail-state" role="status" aria-live="polite">
                  <div className="auth-spinner" aria-hidden="true" />
                  <span>Memuat rincian item…</span>
                </div>
              )}

              {!detailLoading && detailError && (
                <div className="alert alert-error error-with-action" role="alert">
                  <div className="error-with-action-body">
                    <span className="alert-icon">
                      <AlertIcon size={18} />
                    </span>
                    <span>{detailError}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-compact"
                    onClick={() => fetchDetailItems(selectedTx.id)}
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {!detailLoading && !detailError && detailItems.length === 0 && (
                <p className="history-detail-empty">
                  Tidak ada rincian item untuk transaksi ini.
                </p>
              )}

              {!detailLoading && !detailError && detailItems.length > 0 && (
                <ul className="receipt-items">
                  {detailItems.map((item) => (
                    <li key={item.id} className="receipt-item-row">
                      <div className="receipt-item-info">
                        <div className="receipt-item-name">
                          {item.nama_produk_snapshot}
                        </div>
                        <div className="receipt-item-sub money">
                          {item.qty} {item.satuan_snapshot} ×{' '}
                          {formatRupiah(item.harga_jual_snapshot)}
                        </div>
                      </div>
                      <div className="receipt-item-subtotal money">
                        {formatRupiah(item.subtotal)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="receipt-totals history-detail-totals">
              <div className="summary-row">
                <span className="summary-label">Total item</span>
                <span className="summary-value num-tabular">
                  {selectedTx.total_item}
                </span>
              </div>
              <div className="summary-row summary-total-row">
                <span className="summary-total-label">Total Bayar</span>
                <span className="summary-total-value money">
                  {formatRupiah(selectedTx.total_harga)}
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Uang diterima</span>
                <span className="summary-value money">
                  {formatRupiah(selectedTx.uang_diterima)}
                </span>
              </div>
              <div className="change-box is-ready">
                <span className="change-label">Kembalian</span>
                <span className="change-value money">
                  {formatRupiah(selectedTx.kembalian)}
                </span>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={closeDetail}>
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
