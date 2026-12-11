# RU-001 — Product Requirements Document (PRD) RUANG

Versi 1.0 · 29 November 2026 · Pemilik: pengembang tunggal (portofolio)

## 1. Ringkasan produk

RUANG adalah e-commerce bergaya minimalis dengan katalog produk rumah tangga, pakaian, tas, sepatu, alat tulis, dan gaya hidup. Pembeli menelusuri katalog, memasukkan produk ke keranjang, membayar lewat Midtrans (Sandbox), dan melacak pesanan. Admin mengelola katalog, pesanan, pelanggan, ulasan, kupon, dan pengaturan toko.

## 2. Latar belakang dan tujuan

**Latar belakang:** proyek portofolio untuk menunjukkan kemampuan membangun aplikasi fullstack end-to-end: auth, database relasional, pembayaran, panel admin, testing, dan deployment.

**Tujuan:**

1. Alur belanja lengkap berfungsi normal (daftar → belanja → bayar sandbox → pesanan diproses → selesai).
2. Panel admin yang cukup untuk mengelola toko sehari-hari.
3. Kode rapi, teruji, terdokumentasi, dan ter-deploy dengan URL publik.
4. Menjadi sarana belajar (Supabase, Midtrans, i18n, testing) dengan catatan untuk skenario real user.

**Bukan tujuan (non-goals):**

- Menerima uang sungguhan (Midtrans Production).
- COD, laporan/export penjualan, marketplace multi-penjual.
- Aplikasi mobile native.
- Ongkir real-time dari ekspedisi (di MVP memakai tarif flat).

## 3. Persona

| Persona              | Deskripsi                                                | Kebutuhan utama                                                                                               |
| -------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Dinda, pembeli**   | Pembeli online biasa di Indonesia, memakai HP dan laptop | Menemukan produk dengan cepat, checkout singkat, tahu status pesanan, aman                                    |
| **Arif, admin toko** | Pemilik/pengelola toko kecil                             | Menambah produk dengan varian dan stok, memproses pesanan cepat, melihat ringkasan penjualan, membalas ulasan |

## 4. Scope per fase

| Fase         | Cakupan                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MVP**      | Auth email/password, katalog (cari, filter, urut, load more), detail produk dengan varian, keranjang hybrid, checkout (alamat, kurir flat, Midtrans Snap), riwayat dan detail pesanan, pembatalan pesanan belum bayar, admin: login, kategori, produk (varian, stok, gambar), pesanan (status, resi, batal), deploy            |
| **Fase 2**   | Lupa/reset password, verifikasi email, login Google, wishlist, alamat dan profil lengkap, pelacakan, kupon, ulasan (+ balasan admin), email transaksi, pelanggan (admin), dashboard dan grafik, notifikasi admin, pengaturan toko (profil, kurir, pembayaran), pencarian global admin, refund, Inggris, SEO, aksesibilitas, CI |
| **Opsional** | Notifikasi realtime, checkout tamu, akun admin tambahan, ongkir API sungguhan                                                                                                                                                                                                                                                  |

## 5. Kebutuhan fungsional dan user story

Kolom Fase: **M** = MVP, **2** = Fase 2, **O** = Opsional. Prioritas: P0 wajib, P1 penting, P2 bagus.

### 5.1 Autentikasi dan akun

| ID    | User story                                                                                                          | Fase | Prio |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ---- | ---- |
| FR-A1 | Sebagai pembeli, saya ingin mendaftar dengan email dan password, agar bisa berbelanja dan melihat pesanan           | M    | P0   |
| FR-A2 | Sebagai pembeli/admin, saya ingin login dan logout, agar akun saya aman                                             | M    | P0   |
| FR-A3 | Sebagai pembeli, saya ingin mereset password lewat email, agar tetap bisa masuk ketika lupa password                | 2    | P1   |
| FR-A4 | Sebagai pembeli, saya ingin verifikasi email, agar akun valid                                                       | 2    | P1   |
| FR-A5 | Sebagai pembeli, saya ingin login dengan Google, agar praktis                                                       | 2    | P2   |
| FR-A6 | Sebagai pembeli, saya ingin mengubah nama, telepon, foto, dan password, agar data akun saya selalu terbaru          | 2    | P1   |
| FR-A7 | Sebagai pembeli, saya ingin menyimpan beberapa alamat dan menandai alamat utama, agar checkout lebih cepat          | 2    | P1   |
| FR-A8 | Sebagai admin, saya ingin login lewat halaman khusus admin, agar panel pengelolaan toko terpisah dari akses pembeli | M    | P0   |

### 5.2 Katalog dan produk (pembeli)

| ID    | User story                                                                                                                                                  | Fase | Prio |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- |
| FR-C1 | Sebagai pembeli, saya ingin melihat beranda berisi kategori dan produk unggulan, agar langsung menemukan produk yang menarik                                | M    | P0   |
| FR-C2 | Sebagai pembeli, saya ingin menelusuri semua produk dengan filter kategori, harga maksimum, dan urutan, agar menemukan produk sesuai kebutuhan dan anggaran | M    | P0   |
| FR-C3 | Sebagai pembeli, saya ingin mencari produk berdasarkan nama, agar cepat menemukan produk yang sudah saya tahu                                               | M    | P0   |
| FR-C4 | Sebagai pembeli, saya ingin memuat produk berikutnya dengan tombol "Muat lebih banyak", agar bisa terus menjelajah tanpa berpindah halaman                  | M    | P0   |
| FR-C5 | Sebagai pembeli, saya ingin melihat detail produk: galeri, harga, harga coret, deskripsi, varian, stok, agar yakin sebelum membeli                          | M    | P0   |
| FR-C6 | Sebagai pembeli, saya ingin melihat rating dan ulasan pembeli lain, agar bisa menilai kualitas produk sebelum membeli                                       | 2    | P1   |
| FR-C7 | Sebagai pembeli, saya ingin menyimpan produk ke wishlist, agar mudah menemukannya lagi saat ingin membeli                                                   | 2    | P1   |

### 5.3 Keranjang dan checkout

| ID    | User story                                                                                                                                                   | Fase | Prio |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---- |
| FR-K1 | Sebagai pembeli (tamu atau login), saya ingin menambah, mengubah jumlah, dan menghapus item keranjang, agar bisa menyiapkan belanjaan sebelum checkout       | M    | P0   |
| FR-K2 | Sebagai pembeli, saya ingin keranjang tamu tidak hilang setelah saya login, agar tidak perlu memilih ulang produk                                            | M    | P0   |
| FR-K3 | Sebagai pembeli, saya ingin memilih alamat tersimpan atau mengisi alamat baru saat checkout, agar pesanan dikirim ke alamat yang benar                       | M    | P0   |
| FR-K4 | Sebagai pembeli, saya ingin memilih kurir dan melihat ongkir sebelum membayar, agar tahu total biaya sebelum membayar                                        | M    | P0   |
| FR-K5 | Sebagai pembeli, saya ingin memilih metode bayar (transfer bank, QRIS, kartu) dan membayar lewat Midtrans, agar bisa membayar dengan cara yang paling nyaman | M    | P0   |
| FR-K6 | Sebagai pembeli, saya ingin memakai kode kupon saat checkout, agar mendapat potongan harga                                                                   | 2    | P1   |
| FR-K7 | Sebagai pembeli, saya ingin checkout tanpa membuat akun, agar bisa membeli cepat tanpa proses registrasi                                                     | O    | P2   |

### 5.4 Pesanan (pembeli)

| ID    | User story                                                                                                                                                      | Fase | Prio |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- |
| FR-O1 | Sebagai pembeli, saya ingin melihat daftar dan detail pesanan beserta status, agar tahu perkembangan setiap pesanan saya                                        | M    | P0   |
| FR-O2 | Sebagai pembeli, saya ingin membayar ulang pesanan yang masih menunggu pembayaran, agar pesanan tidak batal hanya karena pembayaran pertama gagal atau terlewat | M    | P0   |
| FR-O3 | Sebagai pembeli, saya ingin membatalkan pesanan yang belum dibayar, agar tidak terikat pada pesanan yang tidak jadi saya beli                                   | M    | P1   |
| FR-O4 | Sebagai pembeli, saya ingin melacak pesanan (status, nomor resi, riwayat), agar tahu kapan paket saya sampai                                                    | 2    | P1   |
| FR-O5 | Sebagai pembeli, saya ingin mengajukan refund untuk pesanan selesai, agar uang saya kembali jika barang bermasalah                                              | 2    | P2   |
| FR-O6 | Sebagai pembeli, saya ingin menulis ulasan untuk produk yang sudah saya terima, agar bisa berbagi pengalaman dan membantu pembeli lain                          | 2    | P1   |
| FR-O7 | Sebagai pembeli, saya ingin menerima email konfirmasi pesanan, pembayaran, dan pengiriman, agar punya bukti transaksi dan tahu perkembangan tanpa membuka situs | 2    | P1   |

### 5.5 Admin

| ID     | User story                                                                                                                                                                                                                    | Fase | Prio |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- |
| FR-D1  | Sebagai admin, saya ingin mengelola kategori (tambah, ubah, hapus), agar produk tertata dan mudah ditelusuri pembeli                                                                                                          | M    | P0   |
| FR-D2  | Sebagai admin, saya ingin mengelola produk: nama, deskripsi, kategori, harga, harga coret, varian dengan stok, banyak gambar, aktif/nonaktif, agar katalog selalu akurat, termasuk harga dan stok                             | M    | P0   |
| FR-D3  | Sebagai admin, saya ingin melihat daftar pesanan dengan filter lalu membuka detailnya, agar cepat menemukan pesanan yang perlu diproses                                                                                       | M    | P0   |
| FR-D4  | Sebagai admin, saya ingin mengubah status pesanan, mengisi nomor resi, dan membatalkan pesanan, agar pembeli selalu tahu status terbaru pesanannya                                                                            | M    | P0   |
| FR-D5  | Sebagai admin, saya ingin melihat ringkasan: total penjualan, jumlah pesanan, pesanan baru, pelanggan, grafik, produk terlaris, stok menipis, pesanan terbaru, agar bisa memantau performa toko dan cepat mengambil keputusan | 2    | P1   |
| FR-D6  | Sebagai admin, saya ingin melihat daftar pelanggan dan detailnya, serta menonaktifkan akun, agar bisa mengenal pelanggan dan menindak akun bermasalah                                                                         | 2    | P1   |
| FR-D7  | Sebagai admin, saya ingin membalas dan menyembunyikan ulasan, agar bisa menanggapi pembeli dan menjaga kualitas ulasan                                                                                                        | 2    | P1   |
| FR-D8  | Sebagai admin, saya ingin membuat dan mengelola kupon, agar bisa menjalankan promo untuk menarik pembeli                                                                                                                      | 2    | P1   |
| FR-D9  | Sebagai admin, saya ingin mengatur profil toko, kurir dan tarif, serta metode pembayaran aktif, agar informasi toko, ongkir, dan pilihan bayar sesuai kondisi toko                                                            | 2    | P1   |
| FR-D10 | Sebagai admin, saya ingin menerima notifikasi pesanan baru dan stok menipis, agar bisa segera memproses pesanan dan mengisi ulang stok                                                                                        | 2    | P2   |
| FR-D11 | Sebagai admin, saya ingin mencari pesanan dan produk dari satu kolom pencarian, agar lebih cepat menemukan data yang dicari                                                                                                   | 2    | P2   |
| FR-D12 | Sebagai admin, saya ingin memproses pengajuan refund, agar pengajuan pembeli tertangani dengan jelas                                                                                                                          | 2    | P2   |
| FR-D13 | Sebagai admin, saya ingin menambah admin lain, agar pengelolaan toko bisa dibagi dengan orang lain                                                                                                                            | O    | P2   |

## 6. Aturan bisnis ringkas

(Rincian lengkap di `RU-002-alur-bisnis.md`.)

- Harga dalam Rupiah bulat. Total = subtotal + ongkir − diskon.
- Stok per varian; dikurangi saat order dibuat, dikembalikan saat order batal, gagal, atau kedaluwarsa.
- Harga dan stok selalu dihitung ulang oleh server saat checkout.
- Pesanan dianggap lunas hanya setelah webhook Midtrans valid.
- Ulasan hanya untuk item dari pesanan berstatus Selesai, satu ulasan per item.
- Refund hanya untuk pesanan yang sudah dibayar dan Selesai, maksimal 7 hari setelah selesai.
- Produk yang pernah dipesan tidak dihapus permanen.
- Kategori yang masih punya produk tidak bisa dihapus.

## 7. Kebutuhan non-fungsional

| Area           | Kebutuhan                                                                                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keamanan       | Verifikasi JWT di server, role dari database, validasi Zod pada semua input, rate limit endpoint sensitif, CORS whitelist, signature webhook, tidak ada secret di frontend, upload dibatasi tipe dan ukuran |
| Performa       | Halaman katalog di-render di server dan di-cache; gambar lewat `next/image`; target Lighthouse mobile ≥ 90 pada Beranda dan Detail (sebisa mungkin)                                                         |
| SEO            | Metadata per halaman, Open Graph, sitemap, robots, JSON-LD Product                                                                                                                                          |
| Responsif      | Nyaman dari lebar 360 px sampai desktop                                                                                                                                                                     |
| Dark mode      | Light dan dark, tersimpan, tanpa kedipan                                                                                                                                                                    |
| i18n           | Indonesia (default) dan Inggris; tanpa teks hardcode                                                                                                                                                        |
| Aksesibilitas  | Bisa dipakai dengan keyboard, label dan alt memadai, kontras cukup                                                                                                                                          |
| Keandalan      | Checkout dalam transaksi database; webhook idempoten                                                                                                                                                        |
| Kualitas       | Lint, typecheck, test, CI; cakupan test layanan kritikal ≥ 80%                                                                                                                                              |
| Observabilitas | Log request dengan request id; error tidak membocorkan stack di production                                                                                                                                  |

## 8. Metrik keberhasilan (untuk portofolio)

- Alur end-to-end (register → bayar sandbox → admin kirim → selesai) berhasil tanpa error di URL production.
- Semua ticket MVP selesai dan bertag `v0.1.0-mvp`; semua ticket inti selesai dan bertag `v1.0.0`.
- Test lulus di CI; cakupan layanan kritikal ≥ 80%.
- README memungkinkan orang lain menjalankan proyek dari nol.

## 9. Asumsi dan ketergantungan

- Akun Supabase, Midtrans Sandbox, Render, Vercel, dan GitHub tersedia (tier gratis).
- Desain acuan: tampilan Lovable yang sudah ada, dilengkapi di RU-004.
- Tersedia waktu kerja sekitar 6 jam per hari dengan jadwal fleksibel.

## 10. Risiko

| Risiko                                 | Mitigasi                               |
| -------------------------------------- | -------------------------------------- |
| Kurva belajar Supabase, Midtrans, i18n | Ticket spike dan buffer estimasi       |
| Webhook sulit diuji lokal              | ngrok dan halaman hasil dengan polling |
| Oversell stok                          | Update stok bersyarat dalam transaksi  |
| Scope melebar                          | Pembagian MVP / Fase 2 / Opsional      |

## 11. Glosarium

| Istilah         | Arti                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| Snap            | Antarmuka pembayaran Midtrans berupa popup                                              |
| Webhook         | Panggilan HTTP dari Midtrans ke backend saat status pembayaran berubah                  |
| Sandbox         | Lingkungan uji Midtrans tanpa uang sungguhan                                            |
| Varian          | Pilihan produk (warna/ukuran/"Lainnya") dengan stok sendiri                             |
| Merge keranjang | Penggabungan keranjang tamu ke keranjang akun saat login                                |
| Snapshot        | Salinan data (nama, harga, alamat) pada saat order dibuat agar tidak berubah belakangan |
| Idempoten       | Diproses berkali-kali tetap menghasilkan hasil yang sama                                |

## Ticket terkait

RU-001 (dokumen ini) → RU-002, RU-003, RU-004 → seluruh ticket fitur.
