# Information Architecture & UI Direction — Toko Kelontong Berkah

**Referensi visual:** `stripe-ledgerline-ui-kit-20261227T063818Z-1-001.zip` (`ledgerline` UI Kit v`0.2.0-rc1`) — diadaptasi ke **React + Vite (JavaScript)**, **Light Mode default**, dan prinsip **2 warna utama**.  
**Dokumen terkait:** [01-prd.md](01-prd.md) · [02-system-design.md](02-system-design.md) · [AGENTS.md](../AGENTS.md)

## 1. Prinsip Tata Letak & Navigasi
- **Mobile-first:** dirancang nyaman untuk layar HP (`~360–430px`) dengan satu tangan, lalu melebar rapi menjadi dua kolom di laptop (`>= 1024px`, daftar produk di kiri + keranjang di kanan).
- **Navigasi sesuai peran:**
  - **HP:** bar navigasi bawah ringkas (ikon + label pendek Bahasa Indonesia) + menu/tombol keluar di header.
  - **Laptop:** bar navigasi atas/samping ringkas dengan nama **Toko Kelontong Berkah**, indikator peran (`Admin` / `Kasir`), dan tombol **Keluar**.
- **Item menu Kasir:** `Kasir` · `Riwayat`.
- **Item menu Admin:** `Kasir` · `Riwayat` · `Produk` · `Laporan`.
- Tidak ada dashboard grafik atau widget dekoratif yang tidak diminta MVP.

## 2. Peta Layar & Tugas Utama

| Layar | Rute | Peran | Elemen & Aksi Inti |
| --- | --- | --- | --- |
| **Login** | `/login` | Publik | Logo/nama toko, input email, input password, tombol masuk, pesan error |
| **Kasir (Utama)** | `/kasir` | Admin, Kasir | Cari nama produk, filter kategori sederhana, kartu/baris produk aktif (nama, satuan, harga, sisa stok), tombol tambah, panel/drawer keranjang |
| **Bayar Tunai** | di dalam `/kasir` | Admin, Kasir | Ringkasan total, input uang diterima (rupiah bulat), tombol cepat **Uang Pas, Rp10.000, Rp20.000, Rp50.000, Rp100.000**, tampilan kembalian otomatis, tombol **Simpan Transaksi** |
| **Konfirmasi Selesai** | setelah bayar sukses | Admin, Kasir | Nomor transaksi, daftar item + qty + subtotal, total, uang diterima, kembalian, tombol utama **Transaksi Baru** |
| **Riwayat** | `/riwayat` | Admin, Kasir | Daftar semua transaksi toko urut **terbaru di atas** (`nomor`, `waktu`, `jumlah item`, `total`); klik baris untuk membuka modal/drawer detail item & pembayaran |
| **Produk & Stok** | `/produk` | Admin | Daftar produk (filter aktif/nonaktif), tombol **Tambah Produk**, form ubah (`nama`, `kategori`, `satuan`, `harga jual`, `stok` langsung), tombol **Nonaktifkan / Aktifkan** dengan konfirmasi |
| **Laporan Hari Ini** | `/laporan` | Admin | Tanggal hari ini (WIB), 2 kartu ringkasan angka besar: **Jumlah Transaksi** & **Total Omzet** |

## 3. State Wajib Setiap Layar
- **Loading:** kerangka/spinner ringan tanpa menggeser tata letak; tombol aksi berubah ke status memproses & terkunci.
- **Kosong:** pesan jelas dalam Bahasa Indonesia + aksi lanjutan (contoh: keranjang kosong → "Pilih produk untuk mulai transaksi"; pencarian nihil → "Produk tidak ditemukan"; belum ada transaksi hari ini → angka `0` dan keterangan singkat).
- **Error:** kotak pesan bernada tenang yang menjaga input pengguna tetap ada (terutama isi keranjang bila koneksi gagal saat menyimpan).
- **Sukses:** notifikasi ringkas untuk simpan produk dan layar ringkasan jelas untuk transaksi selesai.
- **Konfirmasi:** dialog sederhana sebelum menonaktifkan produk agar tidak tertekan tidak sengaja.

## 4. Arah Visual & Token (`ledgerline` — 2 Warna Utama, Light Mode)
Gunakan token terukur dari UI kit tanpa menambahkan gradien neon, glow, atau aset merek Stripe:

| Peran Visual | Nilai Hex | Aturan Pemakaian |
| --- | --- | --- |
| **Kanvas utama** | `#ffffff` | Latar halaman dan kartu utama |
| **Permukaan lembut** | `#f6f9fc` | Latar area sekunder, header tabel, panel keranjang |
| **Garis pemisah dekoratif** | `#e3e8ee` | Divider tipis saja (bukan border input, kontras 1.23:1) |
| **Warna 1 — Tinta utama** | `#0d253d` | Judul, teks utama, angka total (kontras 15.57:1, bukan hitam pekat) |
| **Tinta sekunder** | `#273951` | Teks isi pendukung & label (kontras 11.73:1) |
| **Teks muted (di `#ffffff`)** | `#64748d` | Metadata di atas putih saja (4.75:1) |
| **Teks muted (di `#f6f9fc`)** | `#61718a` | Wajib dipakai di `#f6f9fc` (4.69:1; `#64748d` di sana gagal AA) |
| **Warna 2 — Aksen Indigo** | `#533afd` | 1 aksi utama per area (CTA bayar/simpan), tautan aktif (6.19:1) |
| **Aksen hover / press** | `#4434d4` / `#2e2b8c` | Interaksi tombol utama |
| **Tint pill netral/aksen** | `#b9b9f9` (teks `#2e2b8c`) | Tag peran/kategori aktif |
| **Border kontrol interaktif** | `#6e869f` (hover `#4c647d`, fokus `#533afd`) | Input, select, tombol sekunder (AA non-teks `>= 3:1`) |
| **Status semantik (terbatas)** | Sukses `#0a6646`/`#edfaf4` · Error `#b51447`/`#fdf2f5` · Peringatan `#85551a`/`#fdf6ec` | Hanya untuk status stok `0`, validasi error, dan konfirmasi sukses |

## 5. Tipografi, Angka Uang, Bentuk & Ikon
- **Font:** `Inter Variable` (SIL OFL 1.1) untuk seluruh antarmuka; `JetBrains Mono` opsional khusus `nomor_transaksi`.
- **Aturan angka rupiah (`ss01` + `tnum`):** `body` memakai `font-feature-settings: "ss01";`. Semua elemen harga, total, kembalian, stok, dan tabel angka **wajib mendeklarasikan ulang `"ss01", "tnum"` bersamaan** ditambah `font-variant-numeric: tabular-nums;` (karena `font-feature-settings` mengganti nilai warisan, bukan menggabung).
- **Format uang:** tampil sebagai `Rp58.000` (tanpa `,00`, pemisah ribuan titik).
- **Radius & jarak:** input `6px`, tombol/kontrol ringkas `8px`, kartu `12px`, modal/sheet `16px`, badge/CTA pill `9999px`. Target sentuh di HP minimal `44px`.
- **Fokus & gerak:** tampilkan ring fokus keyboard (`2px solid #0d253d`, offset `2px`) dan hormati `prefers-reduced-motion`.
- **Ikon:** gunakan ikon garis sederhana (`24px`, stroke `1.75px`, gaya konsisten seperti set Core di UI kit). **Jangan** mengekstrak/membundel 3.950 *Extended Reference Icon Bank* dari zip karena lisensi pihak ketiganya belum terverifikasi untuk distribusi publik.
