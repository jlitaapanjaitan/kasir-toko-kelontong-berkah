# PRD — POS Toko Kelontong Berkah (MVP)

**Status:** Final untuk MVP (berdasarkan 3 ronde wawancara pemilik/pemangku kepentingan)  
**Dokumen terkait:** [02-system-design.md](02-system-design.md) · [03-information-architecture.md](03-information-architecture.md) · [AGENTS.md](../AGENTS.md)

## 1. Masalah & Tujuan Produk
- **Masalah:** Pencatatan penjualan sembako tunai, hitung kembalian, pengurangan stok, dan rekap omzet harian rentan salah hitung jika dilakukan terpisah.
- **Tujuan MVP:** Satu aplikasi web responsif (utama di HP, nyaman di laptop) untuk mencatat transaksi tunai toko **Toko Kelontong Berkah** dari awal sampai selesai dengan stok akurat dan laporan omzet hari ini khusus Admin.
- **Konteks Toko:** 1 toko sembako, 1 kasir aktif pada satu waktu, selalu terhubung internet (tanpa mode offline).

## 2. Peran & Batas Akses

| Aktivitas | Admin | Kasir |
| --- | :---: | :---: |
| Login email + password (Supabase Auth) | Ya | Ya |
| Membuat transaksi tunai di layar Kasir | Ya | Ya |
| Melihat Riwayat semua transaksi toko & detailnya | Ya | Ya |
| Melihat Laporan Hari Ini (jumlah transaksi + omzet) | Ya | Tidak |
| Tambah / ubah / nonaktifkan produk & harga | Ya | Tidak |
| Ubah angka stok langsung di form produk | Ya | Tidak |
| Ubah / hapus transaksi yang sudah tersimpan | Tidak (MVP) | Tidak |
| Daftar / kelola akun pengguna di dalam aplikasi | Tidak (MVP) | Tidak |

Dua akun disiapkan sejak awal (1 Admin, 1 Kasir) tanpa halaman registrasi mandiri.

## 3. Cakupan Fitur MVP
1. **Login & pembagian peran:** autentikasi email + password lewat Supabase Auth dan pembatasan akses sesuai peran.
2. **Produk & stok (Admin):** kelola `nama`, `kategori`, `satuan` (bilangan bulat: `pcs`, `bungkus`, `liter`, `kg`), `harga jual` (rupiah bulat), `stok` (bilangan bulat `>= 0`), dan status `aktif/nonaktif`. Produk **dinonaktifkan, bukan dihapus**.
3. **Kasir & keranjang:** cari/pilih produk aktif, tambah/kurangi item bilangan bulat, hapus item, hitung subtotal & total otomatis.
4. **Bayar tunai & kembalian:** ketik uang diterima (rupiah bulat, `>= total`) atau tekan tombol cepat **Uang Pas, Rp10.000, Rp20.000, Rp50.000, Rp100.000**; kembalian dihitung otomatis.
5. **Simpan transaksi & potong stok:** stok langsung berkurang sesuai jumlah terjual; stok minus dilarang; transaksi menyimpan **salinan nama, satuan, dan harga** saat terjual; format nomor `TKB-YYYYMMDD-0001`.
6. **Konfirmasi selesai:** tampilkan ringkasan item, total, kembalian, dan tombol **Transaksi Baru**.
7. **Riwayat transaksi (Admin & Kasir):** tampilkan **semua transaksi toko, urut terbaru di atas** (`nomor`, `waktu`, `jumlah item`, `total`), klik untuk membuka detail.
8. **Laporan Hari Ini (Admin saja):** tampilkan **jumlah transaksi** dan **total omzet** hari ini mengikuti zona waktu **WIB (`Asia/Jakarta`)**.

## 4. Data Awal (6 Produk Contoh)

| Nama | Harga Jual | Stok Awal | Asumsi Kategori | Asumsi Satuan |
| --- | ---: | ---: | --- | --- |
| Beras 5 kg | Rp58.000 | 10 | Bahan Pokok | `karung` |
| Minyak Goreng 1 L | Rp17.000 | 12 | Minyak & Bumbu | `liter` |
| Telur 1 kg | Rp29.000 | 8 | Bahan Pokok | `kg` |
| Gula Pasir 1 kg | Rp15.000 | 14 | Bahan Pokok | `kg` |
| Mie Instan (1 bungkus) | Rp3.500 | 24 | Mi & Instan | `bungkus` |
| Garam Dapur (1 bungkus) | Rp2.500 | 20 | Minyak & Bumbu | `bungkus` |

*(Kategori dan satuan di atas adalah asumsi sederhana dan dapat disesuaikan Admin lewat form produk.)*

## 5. Aturan Bisnis Inti
- Semua uang disimpan dan ditampilkan sebagai **rupiah bulat** (bilangan bulat, tanpa sen/desimal).
- Jumlah item di keranjang bilangan bulat `>= 1` dan **tidak boleh melebihi stok tersisa**; stok `0` tidak bisa dibeli.
- Harga jual wajib `> 0`; stok wajib `>= 0`.
- Produk nonaktif disembunyikan dari layar Kasir, tetapi riwayat transaksi lama tetap utuh.
- Transaksi yang sudah disimpan **tidak dapat diubah atau dihapus** di MVP.

## 6. Kriteria Selesai (Acceptance Criteria)
1. Admin dapat login, menambah/mengubah/menonaktifkan produk, dan mengubah angka stok.
2. Kasir tidak dapat mengubah produk/stok maupun mengakses angka Laporan Hari Ini (diblokir di tampilan dan di database).
3. Checkout ditolak bersih jika keranjang kosong, stok tidak cukup, atau uang diterima `< total`.
4. Setelah simpan berhasil, stok berkurang tepat sejumlah qty terjual, kembalian akurat, dan nomor `TKB-YYYYMMDD-0001` unik.
5. Mengubah harga atau menonaktifkan produk tidak mengubah total maupun detail transaksi lama di Riwayat.
6. Laporan Hari Ini Admin sama persis dengan jumlah & penjumlahan transaksi bertanggal hari ini (WIB).
7. Seluruh alur nyaman dioperasikan pada layar HP maupun laptop.

## 7. Menyusul (Di Luar MVP)
- Diskon
- Scan barcode
- Struk cetak
- Mode offline
- Bayar online
- Penjualan desimal/pecahan & timbangan (misal beras 0,5 kg / telur per gram)
- Harga modal & perhitungan laba
- Banyak kasir / shift bersamaan
- Batal/void transaksi dengan pengembalian stok (khusus Admin)
- Riwayat keluar-masuk stok terpisah
- Ringkasan produk terlaris & peringatan stok menipis
- Halaman tambah/nonaktifkan akun Kasir dari dalam aplikasi
