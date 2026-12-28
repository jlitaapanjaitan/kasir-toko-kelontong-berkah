# AGENTS.md — Aturan Pengembangan Toko Kelontong Berkah

File ini menjadi panduan utama bagi AI agent dan kontributor sebelum merencanakan, menulis, atau mengubah kode di repositori ini. Baca dokumen produk di [docs/01-prd.md](docs/01-prd.md), desain sistem di [docs/02-system-design.md](docs/02-system-design.md), dan arsitektur informasi di [docs/03-information-architecture.md](docs/03-information-architecture.md).

## 1. Stack & Konvensi Wajib
- **Frontend:** **React + Vite (JavaScript)** — gunakan `.jsx`/`.js`, **jangan** mengubah proyek ke TypeScript tanpa izin pengguna.
- **Backend/Data:** **Supabase** (Auth email + password, Postgres, Row Level Security, RPC atomik).
- **Deploy:** **GitHub** (repo privat) → **Vercel**.
- **Bahasa UI & pesan:** Bahasa Indonesia yang ringkas, ramah, dan jelas. Nama resmi toko: **Toko Kelontong Berkah** (bukan "Tokoh").
- **Rahasia & env:** gunakan hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di frontend. Jangan pernah commit file `.env`, password, token, atau `service_role` key.

## 2. Aturan Domain yang Tidak Boleh Dilanggar
1. **Rupiah bulat:** semua harga, total, uang diterima, dan kembalian disimpan sebagai bilangan bulat integer (tanpa desimal/floating-point). Tampilkan dengan format `Rp58.000`.
2. **Satuan bulat:** qty produk dan stok selalu bilangan bulat (`>= 1` untuk qty keranjang, `>= 0` untuk stok).
3. **Nonaktifkan, bukan hapus:** produk tidak boleh dihapus fisik dari database. Gunakan status aktif/nonaktif agar riwayat transaksi lama tetap utuh.
4. **Snapshot transaksi:** setiap item transaksi wajib menyimpan salinan `nama`, `satuan`, dan `harga_jual` dari database saat transaksi terjadi.
5. **Stok minus dilarang:** qty keranjang tidak boleh melebihi stok; pengecekan ulang stok dilakukan di sisi server/database.
6. **Transaksi atomik:** penyimpanan header transaksi, item transaksi, dan pengurangan stok wajib satu proses atomik di database (RPC) dengan harga diambil dari server, bukan dipercaya dari client. Cegah klik ganda dengan mengunci tombol selama request berjalan.
7. **Tidak ada edit/hapus transaksi di MVP:** baik Kasir maupun Admin tidak dapat mengubah atau menghapus transaksi yang sudah tersimpan.
8. **Otorisasi di server:** batas akses Admin vs Kasir wajib dijaga lewat **RLS dan fungsi server**, bukan hanya menyembunyikan tombol di UI. Laporan Hari Ini hanya boleh dikembalikan ke Admin.
9. **Zona waktu:** batas "hari ini" dan tanggal pada nomor `TKB-YYYYMMDD-0001` selalu memakai **WIB (`Asia/Jakarta`, UTC+7)**.

## 3. Batas Scope MVP
- Jangan menambahkan fitur dari daftar **"Menyusul"** di [docs/01-prd.md](docs/01-prd.md) (diskon, scan barcode, struk cetak, offline, bayar online, timbangan/desimal, harga modal/laba, multi-kasir/shift, batal/void, riwayat mutasi stok, produk terlaris/stok menipis, halaman kelola user) kecuali pengguna memintanya secara eksplisit.
- Jangan membuat dashboard grafik, landing page marketing, atau pengaturan tema kompleks di luar kebutuhan MVP.

## 4. Aturan UI, Aksesibilitas & UI Kit
- Ikuti arah visual **Light Mode default** dengan 2 warna inti dari `stripe-ledgerline-ui-kit` (kanvas `#ffffff` / `#f6f9fc`, tinta `#0d253d`, aksen indigo `#533afd`) seperti dirinci di [docs/03-information-architecture.md](docs/03-information-architecture.md).
- **Wajib kontras WCAG AA:** jangan gunakan `#64748d` di atas `#f6f9fc` (pakai `#61718a`); border kontrol interaktif memakai `#6e869f`, bukan `#e3e8ee`.
- **Wajib OpenType trap:** saat `body` memakai `font-feature-settings: "ss01"`, setiap elemen uang/angka/tabel wajib mendeklarasikan `"ss01", "tnum"` bersamaan + `font-variant-numeric: tabular-nums`.
- **Aset & lisensi:** jangan menyalin logo/teks Stripe dan **jangan** mengekstrak/membundel 3.950 *Extended Reference Icon Bank* dari file zip UI kit ke repo aplikasi.
- **Responsif:** utamakan kenyamanan layar HP (target sentuh minimal `44px`, tanpa overflow horizontal), lalu pastikan tetap rapi di laptop.
- **State lengkap:** tangani state *loading*, *kosong*, *error* (pertahankan isi keranjang saat simpan gagal), *sukses*, dan konfirmasi sebelum menonaktifkan produk.

## 5. Kebiasaan Kerja & Verifikasi
- Kerjakan dalam irisan kecil sesuai urutan di [docs/02-system-design.md](docs/02-system-design.md). Jangan mengubah file `.zip` referensi atau `INSTALL.md` yang sudah ada.
- Sebelum mengklaim selesai pada suatu perubahan:
  1. Jalankan build (`npm run build`) tanpa error.
  2. Uji alur utama yang terdampak di ukuran layar HP dan laptop.
  3. Untuk fitur login, produk, transaksi, atau laporan: uji nyata dengan akun **Admin** dan akun **Kasir** (pastikan Kasir ditolak di server saat mengakses fungsi Admin).
  4. Laporkan dengan jujur apa yang sudah diuji dan apa yang belum bisa diuji.
- Jika menemukan keputusan produk yang ambigu, tanyakan ke pengguna daripada menebak diam-diam.
