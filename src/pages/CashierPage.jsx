import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { formatRupiah, parseStrictInteger } from '../lib/format.js';
import Modal from '../components/Modal.jsx';
import {
  AlertIcon,
  BoxIcon,
  CartIcon,
  CheckCircleIcon,
  MinusIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons.jsx';

const QUICK_CASH_AMOUNTS = [10000, 20000, 50000, 100000];

const wibDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatWibDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return `${wibDateTimeFormatter.format(date)} WIB`;
}

function getFriendlyErrorMessage(error, fallback) {
  const message = error?.message || '';
  const lower = message.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet Anda. Isi keranjang tidak dihapus.';
  }
  if (error?.code === '42501') {
    return 'Akses ditolak. Masuk ulang dengan akun Admin atau Kasir yang valid.';
  }
  // Pesan bisnis dari RPC create_transaction sudah ramah Bahasa Indonesia
  if (
    error?.code === 'P0001' ||
    error?.code === 'P0002' ||
    error?.code === '22023' ||
    error?.code === '22003'
  ) {
    return message || fallback;
  }
  return fallback;
}

export default function CashierPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // Cart: array of { product_id, nama, satuan, harga_jual, stok, qty }
  const [cart, setCart] = useState([]);
  const [cashInput, setCashInput] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Mobile cart bottom-sheet toggle
  const [cartSheetOpen, setCartSheetOpen] = useState(false);

  // Completed transaction receipt state
  const [completedTx, setCompletedTx] = useState(null);

  const fetchActiveProducts = useCallback(async ({ syncCartStock = false } = {}) => {
    if (!supabase) {
      setLoadError('Konfigurasi Supabase belum tersedia.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase
      .from('products')
      .select('id, nama, kategori, satuan, harga_jual, stok, is_active')
      .eq('is_active', true)
      .order('nama', { ascending: true });

    if (error) {
      setLoadError(
        getFriendlyErrorMessage(error, 'Gagal memuat daftar produk aktif dari server.')
      );
      setLoading(false);
      return;
    }

    const activeList = data ?? [];
    setProducts(activeList);

    // Saat stok dimuat ulang di tengah transaksi, perbarui harga/stok referensi
    // tanpa menghapus item keranjang pengguna secara diam-diam.
    if (syncCartStock) {
      const mapById = new Map(activeList.map((item) => [item.id, item]));
      setCart((prev) =>
        prev.map((entry) => {
          const latest = mapById.get(entry.product_id);
          if (!latest) {
            return { ...entry, unavailable: true, stok: 0 };
          }
          return {
            ...entry,
            nama: latest.nama,
            satuan: latest.satuan,
            harga_jual: latest.harga_jual,
            stok: latest.stok,
            unavailable: false,
          };
        })
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchActiveProducts();
  }, [fetchActiveProducts]);

  const categories = useMemo(() => {
    const unique = new Set();
    for (const item of products) {
      if (item.kategori) unique.add(item.kategori);
    }
    return ['Semua', ...Array.from(unique).sort((a, b) => a.localeCompare(b, 'id'))];
  }, [products]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    for (const item of cart) {
      map.set(item.product_id, item.qty);
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (selectedCategory !== 'Semua' && item.kategori !== selectedCategory) {
        return false;
      }
      if (needle && !item.nama.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const totalHarga = useMemo(
    () => cart.reduce((sum, item) => sum + item.harga_jual * item.qty, 0),
    [cart]
  );

  const cashParsed = useMemo(() => parseStrictInteger(cashInput), [cashInput]);

  const cashStatus = useMemo(() => {
    if (cart.length === 0) {
      return { valid: false, state: 'empty-cart', amount: 0, diff: 0, message: '' };
    }
    if (!cashParsed.ok) {
      if (cashParsed.reason === 'empty') {
        return { valid: false, state: 'empty', amount: 0, diff: 0, message: '' };
      }
      return {
        valid: false,
        state: 'invalid',
        amount: 0,
        diff: 0,
        message: 'Uang diterima harus berupa angka rupiah bulat tanpa titik atau desimal.',
      };
    }
    if (cashParsed.value <= 0) {
      return {
        valid: false,
        state: 'invalid',
        amount: cashParsed.value,
        diff: 0,
        message: 'Uang diterima harus lebih besar dari Rp0.',
      };
    }
    if (cashParsed.value < totalHarga) {
      return {
        valid: false,
        state: 'short',
        amount: cashParsed.value,
        diff: totalHarga - cashParsed.value,
        message: '',
      };
    }
    return {
      valid: true,
      state: 'ready',
      amount: cashParsed.value,
      diff: cashParsed.value - totalHarga,
      message: '',
    };
  }, [cart.length, cashParsed, totalHarga]);

  const hasCartStockProblem = useMemo(
    () => cart.some((item) => item.unavailable || item.qty > item.stok),
    [cart]
  );

  function addToCart(product) {
    if (product.stok <= 0) return;
    setSubmitError('');

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        if (existing.qty >= product.stok) return prev;
        return prev.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                nama: product.nama,
                satuan: product.satuan,
                harga_jual: product.harga_jual,
                stok: product.stok,
                qty: item.qty + 1,
                unavailable: false,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          nama: product.nama,
          satuan: product.satuan,
          harga_jual: product.harga_jual,
          stok: product.stok,
          qty: 1,
          unavailable: false,
        },
      ];
    });
  }

  function updateItemQty(productId, delta) {
    setSubmitError('');
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product_id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (delta > 0 && nextQty > item.stok) return item;
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  }

  function removeItem(productId) {
    setSubmitError('');
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  }

  function handleQuickCash(amount) {
    setSubmitError('');
    setCashInput(String(amount));
  }

  async function handleCheckout(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    if (cart.length === 0) {
      setSubmitError('Keranjang masih kosong. Pilih produk terlebih dahulu.');
      return;
    }

    if (hasCartStockProblem) {
      setSubmitError(
        'Ada item di keranjang yang nonaktif atau melebihi stok tersisa. Hapus atau sesuaikan jumlahnya terlebih dahulu.'
      );
      return;
    }

    if (!cashStatus.valid) {
      setSubmitError(
        cashStatus.state === 'short'
          ? `Uang diterima kurang ${formatRupiah(cashStatus.diff)} dari total transaksi.`
          : cashStatus.message || 'Masukkan nominal uang diterima yang valid.'
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');

    const payloadItems = cart.map((item) => ({
      product_id: item.product_id,
      qty: item.qty,
    }));

    const { data, error } = await supabase.rpc('create_transaction', {
      p_items: payloadItems,
      p_uang_diterima: cashStatus.amount,
    });

    submittingRef.current = false;
    setSubmitting(false);

    if (error) {
      // Pertahankan seluruh isi keranjang agar kasir tidak perlu mengulang input
      setSubmitError(
        getFriendlyErrorMessage(
          error,
          'Gagal menyimpan transaksi. Isi keranjang tetap terjaga, silakan coba lagi.'
        )
      );
      return;
    }

    setCompletedTx(data);
    setCart([]);
    setCashInput('');
    setSubmitError('');
    setCartSheetOpen(false);
    fetchActiveProducts();
  }

  function handleStartNewTransaction() {
    setCompletedTx(null);
    setCart([]);
    setCashInput('');
    setSubmitError('');
    setSearchQuery('');
    setSelectedCategory('Semua');
    setCartSheetOpen(false);
    fetchActiveProducts();
  }

  // Isi panel keranjang & pembayaran tunai (dipakai di sidebar desktop dan sheet HP)
  function renderCartAndPayment() {
    const canSubmit =
      cart.length > 0 && cashStatus.valid && !hasCartStockProblem && !submitting;

    return (
      <div className="cart-panel-content">
        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="empty-state-icon">
              <CartIcon size={22} />
            </div>
            <p className="cart-empty-title">Keranjang masih kosong</p>
            <p className="cart-empty-text">Pilih produk untuk mulai transaksi.</p>
          </div>
        ) : (
          <>
            <ul className="cart-list" aria-label="Item keranjang">
              {cart.map((item) => {
                const isAtMax = item.qty >= item.stok;
                const isInvalidStock = item.unavailable || item.qty > item.stok;
                return (
                  <li
                    key={item.product_id}
                    className={`cart-item${isInvalidStock ? ' is-warning' : ''}`}
                  >
                    <div className="cart-item-top">
                      <div className="cart-item-info">
                        <div className="cart-item-name">{item.nama}</div>
                        <div className="cart-item-unit money">
                          {formatRupiah(item.harga_jual)} / {item.satuan}
                        </div>
                        {item.unavailable ? (
                          <p className="cart-item-alert">
                            Produk sedang nonaktif. Hapus item ini untuk melanjutkan.
                          </p>
                        ) : item.qty > item.stok ? (
                          <p className="cart-item-alert">
                            Stok tersisa <span className="num-tabular">{item.stok}</span>. Kurangi jumlah item.
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => removeItem(item.product_id)}
                        disabled={submitting}
                        aria-label={`Hapus ${item.nama} dari keranjang`}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </div>

                    <div className="cart-item-bottom">
                      <div className="qty-stepper" role="group" aria-label={`Jumlah ${item.nama}`}>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateItemQty(item.product_id, -1)}
                          disabled={submitting}
                          aria-label={`Kurangi jumlah ${item.nama}`}
                        >
                          <MinusIcon size={16} />
                        </button>
                        <span className="qty-value num-tabular" aria-live="polite">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateItemQty(item.product_id, 1)}
                          disabled={submitting || isAtMax || item.unavailable}
                          aria-label={`Tambah jumlah ${item.nama}`}
                        >
                          <PlusIcon size={16} />
                        </button>
                      </div>

                      <div className="cart-item-subtotal money">
                        {formatRupiah(item.harga_jual * item.qty)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <form className="payment-box" onSubmit={handleCheckout} noValidate>
              <div className="summary-row">
                <span className="summary-label">Total item</span>
                <span className="summary-value num-tabular">{totalItems}</span>
              </div>
              <div className="summary-row summary-total-row">
                <span className="summary-total-label">Total Bayar</span>
                <span className="summary-total-value money">
                  {formatRupiah(totalHarga)}
                </span>
              </div>

              <div className="field">
                <label htmlFor="uang-diterima" className="field-label">
                  Uang diterima (Rp)
                </label>
                <input
                  id="uang-diterima"
                  name="uang_diterima"
                  type="text"
                  inputMode="numeric"
                  className={`input num-tabular payment-input${
                    cashStatus.state === 'invalid' || cashStatus.state === 'short'
                      ? ' is-invalid'
                      : ''
                  }`}
                  placeholder="Contoh: 50000"
                  value={cashInput}
                  onChange={(event) => {
                    setSubmitError('');
                    setCashInput(event.target.value);
                  }}
                  disabled={submitting}
                />
              </div>

              <div className="quick-cash-grid" role="group" aria-label="Nominal cepat bayar tunai">
                <button
                  type="button"
                  className={`quick-cash-btn${
                    cashInput === String(totalHarga) ? ' is-active' : ''
                  }`}
                  onClick={() => handleQuickCash(totalHarga)}
                  disabled={submitting}
                >
                  Uang Pas
                </button>
                {QUICK_CASH_AMOUNTS.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    className={`quick-cash-btn money${
                      cashInput === String(amount) ? ' is-active' : ''
                    }`}
                    onClick={() => handleQuickCash(amount)}
                    disabled={submitting}
                  >
                    {formatRupiah(amount)}
                  </button>
                ))}
              </div>

              {cashStatus.state === 'invalid' && (
                <p className="field-error" role="alert">
                  {cashStatus.message}
                </p>
              )}

              {cashStatus.state === 'short' && (
                <div className="change-box is-short" role="status" aria-live="polite">
                  <span className="change-label">Kurang</span>
                  <span className="change-value money">
                    {formatRupiah(cashStatus.diff)}
                  </span>
                </div>
              )}

              {cashStatus.state === 'ready' && (
                <div className="change-box is-ready" role="status" aria-live="polite">
                  <span className="change-label">Kembalian</span>
                  <span className="change-value money">
                    {formatRupiah(cashStatus.diff)}
                  </span>
                </div>
              )}

              {submitError && (
                <div className="alert alert-error error-with-action" role="alert">
                  <div className="error-with-action-body">
                    <span className="alert-icon">
                      <AlertIcon size={18} />
                    </span>
                    <span>{submitError}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-compact"
                    onClick={() => fetchActiveProducts({ syncCartStock: true })}
                    disabled={loading || submitting}
                  >
                    Muat ulang stok
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={!canSubmit}
              >
                {submitting ? 'Menyimpan…' : 'Simpan Transaksi'}
              </button>
            </form>
          </>
        )}
      </div>
    );
  }

  // Layar Konfirmasi Selesai setelah checkout sukses
  if (completedTx) {
    const items = Array.isArray(completedTx.items) ? completedTx.items : [];
    return (
      <section className="page-card receipt-card" aria-labelledby="judul-selesai">
        <div className="receipt-header">
          <div className="receipt-success-icon">
            <CheckCircleIcon size={28} />
          </div>
          <h1 id="judul-selesai" className="page-title">
            Transaksi Berhasil Disimpan
          </h1>
          <p className="page-description">
            Stok produk sudah dikurangi otomatis sesuai jumlah terjual.
          </p>
        </div>

        <div className="receipt-meta">
          <div className="receipt-meta-row">
            <span className="receipt-meta-label">Nomor transaksi</span>
            <span className="receipt-nomor mono">{completedTx.nomor_transaksi}</span>
          </div>
          <div className="receipt-meta-row">
            <span className="receipt-meta-label">Waktu transaksi</span>
            <span className="num-tabular">{formatWibDateTime(completedTx.created_at)}</span>
          </div>
        </div>

        <div className="receipt-items-wrap">
          <h2 className="receipt-section-title">Rincian Item</h2>
          <ul className="receipt-items">
            {items.map((item, idx) => (
              <li key={`${item.product_id}-${idx}`} className="receipt-item-row">
                <div className="receipt-item-info">
                  <div className="receipt-item-name">{item.nama_produk_snapshot}</div>
                  <div className="receipt-item-sub money">
                    {item.qty} {item.satuan_snapshot} × {formatRupiah(item.harga_jual_snapshot)}
                  </div>
                </div>
                <div className="receipt-item-subtotal money">
                  {formatRupiah(item.subtotal)}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="receipt-totals">
          <div className="summary-row">
            <span className="summary-label">Total item</span>
            <span className="summary-value num-tabular">{completedTx.total_item}</span>
          </div>
          <div className="summary-row summary-total-row">
            <span className="summary-total-label">Total</span>
            <span className="summary-total-value money">
              {formatRupiah(completedTx.total_harga)}
            </span>
          </div>
          <div className="summary-row">
            <span className="summary-label">Uang diterima</span>
            <span className="summary-value money">
              {formatRupiah(completedTx.uang_diterima)}
            </span>
          </div>
          <div className="change-box is-ready">
            <span className="change-label">Kembalian</span>
            <span className="change-value money">
              {formatRupiah(completedTx.kembalian)}
            </span>
          </div>
        </div>

        <div className="receipt-actions">
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={handleStartNewTransaction}
          >
            Transaksi Baru
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="cashier-layout">
      {/* Kolom kiri: Katalog produk aktif */}
      <section className="page-card cashier-catalog" aria-labelledby="judul-kasir">
        <header className="cashier-header">
          <div className="page-header">
            <h1 id="judul-kasir" className="page-title">
              Kasir
            </h1>
            <p className="page-description">
              Pilih produk aktif untuk menambah ke keranjang, lalu proses pembayaran tunai.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-compact"
            onClick={() => fetchActiveProducts({ syncCartStock: cart.length > 0 })}
            disabled={loading || submitting}
          >
            <RefreshIcon size={16} />
            <span>Muat ulang</span>
          </button>
        </header>

        {/* Pencarian & filter kategori */}
        <div className="cashier-controls">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true">
              <SearchIcon size={18} />
            </span>
            <input
              type="search"
              className="input search-input"
              placeholder="Cari nama produk..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Cari nama produk"
            />
          </div>

          {categories.length > 1 && (
            <div className="filter-pills" role="group" aria-label="Filter kategori produk">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill${selectedCategory === cat ? ' is-active' : ''}`}
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="empty-state" role="status" aria-live="polite">
            <div className="auth-spinner" aria-hidden="true" />
            <p className="empty-state-title">Memuat…</p>
            <p className="empty-state-text">Mengambil daftar produk aktif.</p>
          </div>
        )}

        {/* Error */}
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
              onClick={() => fetchActiveProducts({ syncCartStock: cart.length > 0 })}
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Kosong */}
        {!loading && !loadError && filteredProducts.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">
              <BoxIcon size={22} />
            </div>
            <h2 className="empty-state-title">
              {products.length === 0
                ? 'Belum ada produk aktif'
                : 'Produk tidak ditemukan'}
            </h2>
            <p className="empty-state-text">
              {products.length === 0
                ? 'Minta Admin menambahkan atau mengaktifkan produk terlebih dahulu.'
                : 'Ubah kata kunci pencarian atau pilih kategori lain.'}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                }}
              >
                Reset Pencarian
              </button>
            )}
          </div>
        )}

        {/* Grid produk aktif */}
        {!loading && !loadError && filteredProducts.length > 0 && (
          <ul className="pos-product-grid" aria-label="Produk aktif">
            {filteredProducts.map((product) => {
              const inCartQty = cartQtyMap.get(product.id) ?? 0;
              const isOutOfStock = product.stok <= 0;
              const isMaxInCart = inCartQty >= product.stok;
              const remainingToAdd = Math.max(0, product.stok - inCartQty);

              return (
                <li
                  key={product.id}
                  className={`pos-product-card${isOutOfStock ? ' is-out' : ''}`}
                >
                  <div className="pos-product-top">
                    <div className="pos-product-info">
                      <h2 className="pos-product-name">{product.nama}</h2>
                      <p className="pos-product-meta">
                        {product.kategori} · {product.satuan}
                      </p>
                    </div>
                    {inCartQty > 0 && (
                      <span className="badge badge-accent num-tabular">
                        Di keranjang: {inCartQty}
                      </span>
                    )}
                  </div>

                  <div className="pos-product-bottom">
                    <div className="pos-product-pricing">
                      <div className="pos-product-price money">
                        {formatRupiah(product.harga_jual)}
                      </div>
                      <div
                        className={`pos-product-stock num-tabular${
                          isOutOfStock ? ' is-empty' : ''
                        }`}
                      >
                        {isOutOfStock
                          ? 'Stok habis'
                          : `Stok: ${product.stok} ${product.satuan}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`btn ${
                        isOutOfStock || isMaxInCart ? 'btn-secondary' : 'btn-primary'
                      } pos-add-btn`}
                      onClick={() => addToCart(product)}
                      disabled={isOutOfStock || isMaxInCart || submitting}
                      aria-label={`Tambah ${product.nama} ke keranjang`}
                    >
                      <PlusIcon size={16} />
                      <span>
                        {isOutOfStock
                          ? 'Habis'
                          : isMaxInCart
                          ? 'Maks'
                          : remainingToAdd > 0 && inCartQty > 0
                          ? 'Tambah'
                          : 'Tambah'}
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Kolom kanan desktop: Panel Keranjang & Bayar Tunai */}
      <aside
        className="page-card cashier-cart-desktop desktop-only"
        aria-labelledby="judul-keranjang"
      >
        <div className="cart-panel-header">
          <h2 id="judul-keranjang" className="cart-panel-title">
            Keranjang
          </h2>
          {totalItems > 0 && (
            <span className="badge badge-accent num-tabular">{totalItems} item</span>
          )}
        </div>
        {renderCartAndPayment()}
      </aside>

      {/* Bar ringkasan keranjang khusus HP (di atas bottom nav) */}
      <div className="mobile-cart-bar mobile-only" role="region" aria-label="Ringkasan keranjang">
        <div className="mobile-cart-bar-info">
          <span className="mobile-cart-bar-count num-tabular">
            {totalItems > 0 ? `${totalItems} item` : 'Keranjang kosong'}
          </span>
          <span className="mobile-cart-bar-total money">
            {formatRupiah(totalHarga)}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCartSheetOpen(true)}
        >
          <CartIcon size={18} />
          <span>{totalItems > 0 ? 'Bayar' : 'Keranjang'}</span>
        </button>
      </div>

      {/* Bottom sheet keranjang & bayar khusus HP */}
      <Modal
        open={cartSheetOpen}
        title={`Keranjang (${totalItems} item)`}
        description="Sesuaikan jumlah item, isi uang diterima, lalu simpan transaksi."
        onClose={() => {
          if (!submitting) setCartSheetOpen(false);
        }}
        disableClose={submitting}
      >
        {renderCartAndPayment()}
      </Modal>
    </div>
  );
}
