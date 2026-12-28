# System Design — POS Toko Kelontong Berkah (MVP)

**Stack:** React + Vite (JavaScript) · Supabase (Auth, Postgres, RLS) · GitHub · Vercel  
**Dokumen terkait:** [01-prd.md](01-prd.md) · [03-information-architecture.md](03-information-architecture.md) · [AGENTS.md](../AGENTS.md)

## 1. Arsitektur Ringkas
- **Frontend:** Aplikasi web SPA dengan **React + Vite (JavaScript)**, mobile-first, di-deploy melalui **GitHub → Vercel**. Tidak memakai server backend terpisah.
- **Autentikasi & Database:** **Supabase Auth** (email + password) dan **Supabase Postgres** dengan **Row Level Security (RLS)** aktif di semua tabel.
- **Konfigurasi:** Kunci publik Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) disimpan di environment variable lokal/Vercel. Kunci rahasia (`service_role`) **tidak pernah** dikirim ke browser atau di-commit ke Git.
- **Zona Waktu:** Semua batas "hari ini" dan tanggal pada nomor transaksi dihitung di **WIB (`Asia/Jakarta`, UTC+7)**.

## 2. Model Data Konseptual (Tanpa SQL)
- **`profiles`** — 1 baris per akun auth: `id` (terhubung ke Supabase Auth), `nama`, `role` (`admin` | `kasir`), `created_at`. Dibuat saat seed awal (1 Admin, 1 Kasir).
- **`products`** — katalog sembako: `id`, `nama`, `kategori`, `satuan`, `harga_jual` (integer rupiah bulat, `> 0`), `stok` (integer, `>= 0`), `is_active` (boolean, default `true`), `updated_at`. Produk **dinonaktifkan** (`is_active = false`), **bukan dihapus**.
- **`transactions`** — header transaksi: `id`, `nomor_transaksi` (unik, format `TKB-YYYYMMDD-0001`), `created_by` (id akun pembuat), `total_item` (jumlah seluruh qty), `total_harga` (integer rupiah bulat), `uang_diterima` (integer rupiah bulat), `kembalian` (integer rupiah bulat), `created_at` (timestamp).
- **`transaction_items`** — baris item transaksi: `id`, `transaction_id`, `product_id` (referensi), **`nama_produk_snapshot`**, **`satuan_snapshot`**, **`harga_jual_snapshot`** (integer rupiah bulat), `qty` (integer `>= 1`), `subtotal` (integer rupiah bulat). Snapshot memastikan perubahan harga/nonaktif produk tidak mengubah riwayat lama.
- **Penomoran Harian:** penghitung urutan harian per tanggal WIB agar `TKB-YYYYMMDD-0001` selalu unik dan tidak bentrok.

## 3. Aturan Keamanan & RLS

| Tabel / Operasi | Admin | Kasir | Belum Login |
| --- | :---: | :---: | :---: |
| `profiles` — baca profil sendiri | Ya | Ya | Tidak |
| `profiles` — ubah `role` dari client | Tidak | Tidak | Tidak |
| `products` — baca | Semua (aktif & nonaktif) | Produk aktif saja | Tidak |
| `products` — tambah / ubah / nonaktif | Ya | Tidak | Tidak |
| `products` — hapus fisik | Tidak | Tidak | Tidak |
| `transactions` & `transaction_items` — baca | Semua | Semua | Tidak |
| `transactions` & `transaction_items` — ubah / hapus | Tidak | Tidak | Tidak |
| Checkout (simpan transaksi + potong stok) | Lewat fungsi server atomik | Lewat fungsi server atomik | Tidak |
| Ringkasan Laporan Hari Ini (jumlah + omzet) | Lewat fungsi server khusus Admin | Ditolak di server | Tidak |

> **Catatan keamanan:** Pembatasan peran **tidak boleh** hanya menyembunyikan menu di UI; wajib ditegakkan di RLS dan fungsi database/RPC. Perlu diketahui bahwa Kasir bisa melihat seluruh daftar `transactions`, sehingga blokir Laporan Hari Ini tetap ditegakkan di navigasi dan endpoint ringkasan khusus Admin.

## 4. Alur Simpan Transaksi Atomik
Checkout tidak dilakukan dengan beberapa request terpisah dari browser, melainkan lewat **1 panggilan fungsi atomik di database (RPC)**:
1. Browser mengunci tombol **Simpan Transaksi** *(disable + loading)* untuk mencegah klik ganda.
2. Server memverifikasi pengguna sudah login dan perannya sah (`admin` atau `kasir`).
3. Server memvalidasi keranjang tidak kosong, tidak ada produk duplikat tak digabung, semua `qty` bilangan bulat `>= 1`, dan `uang_diterima` bilangan bulat.
4. Di dalam satu transaksi database, server mengunci baris produk terkait, memastikan `is_active = true`, membaca **`harga_jual` terbaru dari database** (bukan percaya angka dari browser), dan memastikan `stok >= qty`.
5. Server menghitung `subtotal`, `total_harga`, `total_item`, memvalidasi `uang_diterima >= total_harga`, dan menghitung `kembalian`.
6. Server membuat `nomor_transaksi` (`TKB-YYYYMMDD-0001` WIB), menyimpan `transactions` + `transaction_items` (dengan snapshot nama, satuan, harga), dan mengurangi `products.stok`.
7. Jika satu langkah saja gagal, seluruh perubahan dibatalkan (*rollback*) sehingga tidak pernah ada stok minus atau transaksi tersimpan setengah.

## 5. Kasus Gagal & Pemulihan

| Kondisi Gagal | Respons Sistem | Pemulihan Pengguna |
| --- | --- | --- |
| Login salah / sesi berakhir | Tolak masuk dengan pesan ramah tanpa detail sensitif | Login ulang; data tetap aman |
| Kasir mencoba akses halaman/data Admin | Ditolak UI dan database | Kembali ke layar Kasir |
| Keranjang kosong / uang `< total` / non-bulat | Tombol simpan ditolak dengan pesan kekurangan bayar | Tambah item / tekan **Uang Pas** atau isi nominal valid |
| Stok 0 atau stok berubah saat bayar | Transaksi batal utuh (stok tidak berubah), sebutkan nama produk yang kurang | Muat ulang stok, sesuaikan qty, lalu ulangi |
| Produk dinonaktifkan tepat sebelum checkout | Transaksi batal utuh, minta item dihapus dari keranjang | Hapus item tersebut dan lanjutkan transaksi |
| Klik ganda / koneksi lambat | Tombol terkunci selama proses menyimpan | Tunggu respons hingga sukses/gagal |
| Jaringan putus saat menyimpan | Tampilkan pesan gagal; **isi keranjang tidak dihapus** | Ulangi simpan saat koneksi pulih |
| Validasi form produk gagal (nama kosong, harga `<= 0`, stok `< 0`) | Tolak simpan, tandai field bermasalah | Perbaiki input lalu simpan lagi |

## 6. Urutan Pengerjaan Bertahap
1. **Setup proyek & Supabase:** init React + Vite (JS), hubungkan GitHub privat, buat skema tabel + RLS + fungsi atomik + seed 2 akun & 6 produk contoh.
2. **Auth & peran:** halaman Login, cek sesi, guard rute & navigasi Admin/Kasir.
3. **Produk & stok (Admin):** daftar, tambah, ubah harga/data/stok langsung, dan aktif/nonaktif produk.
4. **Kasir & bayar tunai:** katalog aktif, keranjang, tombol cepat bayar tunai, hitung kembalian otomatis.
5. **Checkout atomik & konfirmasi:** sambungkan RPC simpan transaksi, cegah double-submit, tangani error, layar konfirmasi selesai.
6. **Riwayat & Laporan Hari Ini:** daftar semua transaksi terbaru di atas + detail, serta kartu Laporan Hari Ini khusus Admin.
7. **Uji & deploy Vercel:** uji semua skenario dengan akun Admin & Kasir nyata di HP/laptop, cek Preview/Production, dan verifikasi tidak ada rahasia di repo.
