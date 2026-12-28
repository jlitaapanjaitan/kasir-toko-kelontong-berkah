import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { formatRupiah, parseStrictInteger } from '../lib/format.js';
import Modal from '../components/Modal.jsx';
import {
  AlertIcon,
  BanIcon,
  BoxIcon,
  CheckCircleIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
} from '../components/Icons.jsx';

const DEFAULT_CATEGORIES = ['Bahan Pokok', 'Minyak & Bumbu', 'Mi & Instan'];
const DEFAULT_UNITS = ['pcs', 'bungkus', 'karung', 'liter', 'kg'];

const EMPTY_FORM = {
  nama: '',
  kategori: '',
  satuan: 'pcs',
  harga_jual: '',
  stok: '0',
};

function validateProductForm(form) {
  const errors = {};

  const nama = form.nama.trim();
  if (!nama) {
    errors.nama = 'Nama produk wajib diisi.';
  }

  const kategori = form.kategori.trim();
  if (!kategori) {
    errors.kategori = 'Kategori wajib diisi.';
  }

  const satuan = form.satuan.trim();
  if (!satuan) {
    errors.satuan = 'Satuan wajib diisi.';
  }

  const hargaParsed = parseStrictInteger(form.harga_jual);
  if (!hargaParsed.ok) {
    errors.harga_jual =
      hargaParsed.reason === 'empty'
        ? 'Harga jual wajib diisi.'
        : 'Harga jual harus berupa angka rupiah bulat tanpa titik, koma, atau desimal.';
  } else if (hargaParsed.value <= 0) {
    errors.harga_jual = 'Harga jual harus lebih besar dari Rp0.';
  }

  const stokParsed = parseStrictInteger(form.stok);
  if (!stokParsed.ok) {
    errors.stok =
      stokParsed.reason === 'empty'
        ? 'Stok wajib diisi.'
        : 'Stok harus berupa bilangan bulat tanpa desimal.';
  } else if (stokParsed.value < 0) {
    errors.stok = 'Stok tidak boleh bernilai negatif.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, payload: null };
  }

  return {
    valid: true,
    errors: {},
    payload: {
      nama,
      kategori,
      satuan,
      harga_jual: hargaParsed.value,
      stok: stokParsed.value,
    },
  };
}

function getFriendlySupabaseError(error, fallbackMessage) {
  const code = error?.code || '';
  const message = (error?.message || '').toLowerCase();

  if (code === '42501' || message.includes('permission denied') || message.includes('row-level security')) {
    return 'Akses ditolak. Hanya akun Admin yang dapat mengubah data produk.';
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
  }
  if (code === '23514' || message.includes('check constraint')) {
    return 'Data produk tidak valid. Pastikan nama terisi, harga > 0, dan stok >= 0.';
  }
  return fallbackMessage;
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', message: string }

  // State form tambah/ubah
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // State konfirmasi nonaktifkan & proses aktifkan/nonaktifkan
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const fetchProducts = useCallback(async () => {
    if (!supabase) {
      setLoadError('Konfigurasi Supabase belum tersedia.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase
      .from('products')
      .select('id, nama, kategori, satuan, harga_jual, stok, is_active, updated_at')
      .order('is_active', { ascending: false })
      .order('nama', { ascending: true });

    if (error) {
      setLoadError(
        getFriendlySupabaseError(error, 'Gagal memuat daftar produk dari server.')
      );
      setLoading(false);
      return;
    }

    setProducts(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    for (const item of products) {
      if (item.is_active) active += 1;
      else inactive += 1;
    }
    return { all: products.length, active, inactive };
  }, [products]);

  const categorySuggestions = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    for (const item of products) {
      if (item.kategori) set.add(item.kategori);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [products]);

  const unitSuggestions = useMemo(() => {
    const set = new Set(DEFAULT_UNITS);
    for (const item of products) {
      if (item.satuan) set.add(item.satuan);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (statusFilter === 'active') {
      return products.filter((item) => item.is_active);
    }
    if (statusFilter === 'inactive') {
      return products.filter((item) => !item.is_active);
    }
    return products;
  }, [products, statusFilter]);

  function openCreateModal() {
    setEditingProduct(null);
    setFormValues(EMPTY_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setFormValues({
      nama: product.nama ?? '',
      kategori: product.kategori ?? '',
      satuan: product.satuan ?? '',
      harga_jual: String(product.harga_jual ?? ''),
      stok: String(product.stok ?? 0),
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  }

  function closeFormModal() {
    if (saving) return;
    setFormOpen(false);
    setEditingProduct(null);
    setFieldErrors({});
    setFormError('');
  }

  function handleFieldChange(field, value) {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const { valid, errors, payload } = validateProductForm(formValues);
    if (!valid) {
      setFieldErrors(errors);
      setFormError('Periksa kembali isian yang ditandai di bawah.');
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setFormError('');
    setNotice(null);

    if (editingProduct) {
      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', editingProduct.id)
        .select('id, nama, kategori, satuan, harga_jual, stok, is_active, updated_at')
        .single();

      setSaving(false);

      if (error) {
        setFormError(
          getFriendlySupabaseError(
            error,
            'Gagal menyimpan perubahan produk. Input Anda tetap terjaga, silakan coba lagi.'
          )
        );
        return;
      }

      setProducts((prev) =>
        prev
          .map((item) => (item.id === data.id ? data : item))
          .sort((a, b) => {
            if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
            return a.nama.localeCompare(b.nama, 'id');
          })
      );
      setFormOpen(false);
      setEditingProduct(null);
      setNotice({
        type: 'success',
        message: `Produk "${data.nama}" berhasil diperbarui.`,
      });
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select('id, nama, kategori, satuan, harga_jual, stok, is_active, updated_at')
        .single();

      setSaving(false);

      if (error) {
        setFormError(
          getFriendlySupabaseError(
            error,
            'Gagal menambahkan produk baru. Input Anda tetap terjaga, silakan coba lagi.'
          )
        );
        return;
      }

      setProducts((prev) =>
        [...prev, data].sort((a, b) => {
          if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
          return a.nama.localeCompare(b.nama, 'id');
        })
      );
      setFormOpen(false);
      setNotice({
        type: 'success',
        message: `Produk "${data.nama}" berhasil ditambahkan.`,
      });
    }
  }

  async function updateActiveStatus(product, nextActive) {
    if (!product || togglingId) return;

    setTogglingId(product.id);
    setNotice(null);

    const { data, error } = await supabase
      .from('products')
      .update({ is_active: nextActive })
      .eq('id', product.id)
      .select('id, nama, kategori, satuan, harga_jual, stok, is_active, updated_at')
      .single();

    setTogglingId(null);

    if (error) {
      setNotice({
        type: 'error',
        message: getFriendlySupabaseError(
          error,
          `Gagal ${nextActive ? 'mengaktifkan' : 'menonaktifkan'} produk "${product.nama}".`
        ),
      });
      setDeactivateTarget(null);
      return;
    }

    setProducts((prev) =>
      prev
        .map((item) => (item.id === data.id ? data : item))
        .sort((a, b) => {
          if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
          return a.nama.localeCompare(b.nama, 'id');
        })
    );
    setDeactivateTarget(null);
    setNotice({
      type: 'success',
      message: nextActive
        ? `Produk "${data.nama}" kembali aktif dan tampil di layar Kasir.`
        : `Produk "${data.nama}" dinonaktifkan dan disembunyikan dari layar Kasir.`,
    });
  }

  return (
    <section className="page-card" aria-labelledby="judul-produk">
      <header className="page-header-row">
        <div className="page-header">
          <h1 id="judul-produk" className="page-title">
            Produk & Stok
          </h1>
          <p className="page-description">
            Kelola daftar produk, harga jual rupiah bulat, stok langsung, dan status aktif
            atau nonaktif. Produk tidak dihapus agar riwayat transaksi lama tetap utuh.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary page-header-cta"
          onClick={openCreateModal}
          disabled={loading}
        >
          <PlusIcon size={18} />
          <span>Tambah Produk</span>
        </button>
      </header>

      {notice && (
        <div
          className={`alert ${
            notice.type === 'success' ? 'alert-success' : 'alert-error'
          } page-notice`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <span className="alert-icon">
            {notice.type === 'success' ? (
              <CheckCircleIcon size={18} />
            ) : (
              <AlertIcon size={18} />
            )}
          </span>
          <span>{notice.message}</span>
        </div>
      )}

      {/* Toolbar filter status */}
      <div className="products-toolbar">
        <div className="filter-pills" role="group" aria-label="Filter status produk">
          <button
            type="button"
            className={`filter-pill${statusFilter === 'all' ? ' is-active' : ''}`}
            aria-pressed={statusFilter === 'all'}
            onClick={() => setStatusFilter('all')}
          >
            Semua <span className="filter-pill-count num-tabular">{counts.all}</span>
          </button>
          <button
            type="button"
            className={`filter-pill${statusFilter === 'active' ? ' is-active' : ''}`}
            aria-pressed={statusFilter === 'active'}
            onClick={() => setStatusFilter('active')}
          >
            Aktif <span className="filter-pill-count num-tabular">{counts.active}</span>
          </button>
          <button
            type="button"
            className={`filter-pill${statusFilter === 'inactive' ? ' is-active' : ''}`}
            aria-pressed={statusFilter === 'inactive'}
            onClick={() => setStatusFilter('inactive')}
          >
            Nonaktif{' '}
            <span className="filter-pill-count num-tabular">{counts.inactive}</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={fetchProducts}
          disabled={loading}
          aria-label="Muat ulang daftar produk"
        >
          <RefreshIcon size={16} />
          <span>Muat ulang</span>
        </button>
      </div>

      {/* State: Loading */}
      {loading && (
        <div className="empty-state" role="status" aria-live="polite">
          <div className="auth-spinner" aria-hidden="true" />
          <p className="empty-state-title">Memuat…</p>
          <p className="empty-state-text">Mengambil daftar produk dari database.</p>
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
            onClick={fetchProducts}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* State: Kosong (total atau hasil filter) */}
      {!loading && !loadError && filteredProducts.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <BoxIcon size={22} />
          </div>
          <h2 className="empty-state-title">
            {products.length === 0
              ? 'Belum ada produk'
              : statusFilter === 'inactive'
              ? 'Belum ada produk nonaktif'
              : 'Belum ada produk aktif'}
          </h2>
          <p className="empty-state-text">
            {products.length === 0
              ? 'Tambahkan produk pertama untuk mulai mengelola harga dan stok toko.'
              : 'Ubah filter status untuk melihat produk lainnya.'}
          </p>
          {products.length === 0 ? (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <PlusIcon size={18} />
              <span>Tambah Produk</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStatusFilter('all')}
            >
              Tampilkan Semua Produk
            </button>
          )}
        </div>
      )}

      {/* Daftar produk: Tabel desktop (>= 1024px) */}
      {!loading && !loadError && filteredProducts.length > 0 && (
        <>
          <div className="table-wrap desktop-only">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Produk</th>
                  <th scope="col">Kategori</th>
                  <th scope="col" className="col-num">
                    Harga Jual
                  </th>
                  <th scope="col" className="col-num">
                    Stok
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className="col-actions">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const isBusy = togglingId === product.id;
                  const isOutOfStock = product.stok === 0;
                  return (
                    <tr
                      key={product.id}
                      className={product.is_active ? '' : 'is-inactive-row'}
                    >
                      <td>
                        <div className="product-cell-name">{product.nama}</div>
                        <div className="product-cell-sub">Satuan: {product.satuan}</div>
                      </td>
                      <td className="product-cell-cat">{product.kategori}</td>
                      <td className="col-num money">{formatRupiah(product.harga_jual)}</td>
                      <td className="col-num num-tabular">
                        <span
                          className={
                            isOutOfStock ? 'stock-chip stock-chip-empty' : 'stock-text'
                          }
                        >
                          {product.stok}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            product.is_active ? 'badge-success' : 'badge-inactive'
                          }`}
                        >
                          {product.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-compact"
                            onClick={() => openEditModal(product)}
                            disabled={isBusy}
                            aria-label={`Ubah produk ${product.nama}`}
                          >
                            <EditIcon size={16} />
                            <span>Ubah</span>
                          </button>
                          {product.is_active ? (
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-compact"
                              onClick={() => setDeactivateTarget(product)}
                              disabled={isBusy}
                              aria-label={`Nonaktifkan produk ${product.nama}`}
                            >
                              <BanIcon size={16} />
                              <span>Nonaktifkan</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-secondary btn-compact"
                              onClick={() => updateActiveStatus(product, true)}
                              disabled={isBusy}
                              aria-label={`Aktifkan kembali produk ${product.nama}`}
                            >
                              <CheckCircleIcon size={16} />
                              <span>{isBusy ? 'Memproses…' : 'Aktifkan'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Daftar produk: Kartu HP (< 1024px) */}
          <ul className="product-card-list mobile-only" aria-label="Daftar produk">
            {filteredProducts.map((product) => {
              const isBusy = togglingId === product.id;
              const isOutOfStock = product.stok === 0;
              return (
                <li
                  key={product.id}
                  className={`product-card${product.is_active ? '' : ' is-inactive'}`}
                >
                  <div className="product-card-top">
                    <div className="product-card-info">
                      <h2 className="product-card-name">{product.nama}</h2>
                      <p className="product-card-meta">
                        {product.kategori} · {product.satuan}
                      </p>
                    </div>
                    <span
                      className={`badge ${
                        product.is_active ? 'badge-success' : 'badge-inactive'
                      }`}
                    >
                      {product.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <div className="product-card-metrics">
                    <div className="metric-block">
                      <span className="metric-label">Harga jual</span>
                      <span className="metric-value money">
                        {formatRupiah(product.harga_jual)}
                      </span>
                    </div>
                    <div className="metric-block">
                      <span className="metric-label">Stok</span>
                      <span
                        className={`metric-value num-tabular${
                          isOutOfStock ? ' stock-text-empty' : ''
                        }`}
                      >
                        {product.stok} {product.satuan}
                      </span>
                    </div>
                  </div>

                  <div className="product-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => openEditModal(product)}
                      disabled={isBusy}
                    >
                      <EditIcon size={16} />
                      <span>Ubah</span>
                    </button>
                    {product.is_active ? (
                      <button
                        type="button"
                        className="btn btn-danger-outline"
                        onClick={() => setDeactivateTarget(product)}
                        disabled={isBusy}
                      >
                        <BanIcon size={16} />
                        <span>Nonaktifkan</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => updateActiveStatus(product, true)}
                        disabled={isBusy}
                      >
                        <CheckCircleIcon size={16} />
                        <span>{isBusy ? 'Memproses…' : 'Aktifkan'}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Modal Form Tambah / Ubah Produk */}
      <Modal
        open={formOpen}
        title={editingProduct ? 'Ubah Produk' : 'Tambah Produk'}
        description={
          editingProduct
            ? 'Perubahan harga dan stok langsung berlaku untuk transaksi berikutnya. Riwayat transaksi lama tidak berubah.'
            : 'Isi data produk baru dengan harga rupiah bulat dan stok bilangan bulat.'
        }
        onClose={closeFormModal}
        disableClose={saving}
      >
        <form className="modal-form" onSubmit={handleFormSubmit} noValidate>
          {formError && (
            <div className="alert alert-error" role="alert">
              <span className="alert-icon">
                <AlertIcon size={18} />
              </span>
              <span>{formError}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="product-nama" className="field-label">
              Nama produk
            </label>
            <input
              id="product-nama"
              name="nama"
              type="text"
              className={`input${fieldErrors.nama ? ' is-invalid' : ''}`}
              placeholder="Contoh: Beras 5 kg"
              value={formValues.nama}
              onChange={(event) => handleFieldChange('nama', event.target.value)}
              disabled={saving}
              aria-invalid={Boolean(fieldErrors.nama)}
              aria-describedby={fieldErrors.nama ? 'err-nama' : undefined}
            />
            {fieldErrors.nama && (
              <p id="err-nama" className="field-error">
                {fieldErrors.nama}
              </p>
            )}
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="product-kategori" className="field-label">
                Kategori
              </label>
              <input
                id="product-kategori"
                name="kategori"
                type="text"
                list="kategori-options"
                className={`input${fieldErrors.kategori ? ' is-invalid' : ''}`}
                placeholder="Pilih atau ketik kategori"
                value={formValues.kategori}
                onChange={(event) => handleFieldChange('kategori', event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.kategori)}
                aria-describedby={fieldErrors.kategori ? 'err-kategori' : undefined}
              />
              <datalist id="kategori-options">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {fieldErrors.kategori && (
                <p id="err-kategori" className="field-error">
                  {fieldErrors.kategori}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="product-satuan" className="field-label">
                Satuan
              </label>
              <input
                id="product-satuan"
                name="satuan"
                type="text"
                list="satuan-options"
                className={`input${fieldErrors.satuan ? ' is-invalid' : ''}`}
                placeholder="pcs, bungkus, kg…"
                value={formValues.satuan}
                onChange={(event) => handleFieldChange('satuan', event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.satuan)}
                aria-describedby={fieldErrors.satuan ? 'err-satuan' : undefined}
              />
              <datalist id="satuan-options">
                {unitSuggestions.map((unit) => (
                  <option key={unit} value={unit} />
                ))}
              </datalist>
              {fieldErrors.satuan && (
                <p id="err-satuan" className="field-error">
                  {fieldErrors.satuan}
                </p>
              )}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="product-harga" className="field-label">
                Harga jual (Rp)
              </label>
              <input
                id="product-harga"
                name="harga_jual"
                type="text"
                inputMode="numeric"
                className={`input num-tabular${fieldErrors.harga_jual ? ' is-invalid' : ''}`}
                placeholder="Contoh: 15000"
                value={formValues.harga_jual}
                onChange={(event) => handleFieldChange('harga_jual', event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.harga_jual)}
                aria-describedby={fieldErrors.harga_jual ? 'err-harga' : 'hint-harga'}
              />
              {fieldErrors.harga_jual ? (
                <p id="err-harga" className="field-error">
                  {fieldErrors.harga_jual}
                </p>
              ) : (
                <p id="hint-harga" className="field-hint">
                  Rupiah bulat tanpa titik atau desimal (contoh: <span className="money">15000</span>).
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="product-stok" className="field-label">
                Stok
              </label>
              <input
                id="product-stok"
                name="stok"
                type="text"
                inputMode="numeric"
                className={`input num-tabular${fieldErrors.stok ? ' is-invalid' : ''}`}
                placeholder="Contoh: 10"
                value={formValues.stok}
                onChange={(event) => handleFieldChange('stok', event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.stok)}
                aria-describedby={fieldErrors.stok ? 'err-stok' : 'hint-stok'}
              />
              {fieldErrors.stok ? (
                <p id="err-stok" className="field-error">
                  {fieldErrors.stok}
                </p>
              ) : (
                <p id="hint-stok" className="field-hint">
                  Angka bulat minimal <span className="num-tabular">0</span>.
                </p>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeFormModal}
              disabled={saving}
            >
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Menyimpan…' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Dialog Konfirmasi Nonaktifkan */}
      <Modal
        open={Boolean(deactivateTarget)}
        title="Nonaktifkan produk?"
        description={
          deactivateTarget
            ? `Produk "${deactivateTarget.nama}" akan disembunyikan dari layar Kasir. Data produk dan riwayat transaksi lama tetap tersimpan aman.`
            : ''
        }
        onClose={() => {
          if (!togglingId) setDeactivateTarget(null);
        }}
        disableClose={Boolean(togglingId)}
        size="sm"
      >
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDeactivateTarget(null)}
            disabled={Boolean(togglingId)}
          >
            Batal
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => updateActiveStatus(deactivateTarget, false)}
            disabled={Boolean(togglingId)}
          >
            {togglingId ? 'Menonaktifkan…' : 'Ya, Nonaktifkan'}
          </button>
        </div>
      </Modal>
    </section>
  );
}
