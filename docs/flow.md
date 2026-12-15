# RU-002 — Alur Bisnis dan State Machine

Dokumen ini menjadi acuan semua ticket yang menyentuh pesanan, pembayaran, stok, kupon, ulasan, dan refund.

## 1. Hak akses ringkas

| Kemampuan                                | Tamu    | User         | Admin |
| ---------------------------------------- | ------- | ------------ | ----- |
| Lihat katalog dan detail produk          | ✔       | ✔            | ✔     |
| Keranjang (lokal)                        | ✔       | ✔ (database) | —     |
| Checkout dan bayar                       | ✘ (MVP) | ✔            | —     |
| Lihat pesanan sendiri                    | ✘       | ✔            | —     |
| Lacak pesanan publik (invoice + email)   | ✔       | ✔            | —     |
| Wishlist, alamat, profil, ulasan, refund | ✘       | ✔            | —     |
| Panel admin                              | ✘       | ✘            | ✔     |

## 2. Alur pembelian utama

```mermaid
sequenceDiagram
    participant U as Pembeli
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    participant MT as Midtrans
    U->>FE: Klik Bayar di checkout
    FE->>BE: POST /api/checkout (alamat, kurir, metode)
    BE->>DB: Transaksi: validasi varian, hitung ulang harga, kurangi stok, buat Order + Items
    BE-->>FE: Order (PENDING_PAYMENT)
    FE->>BE: POST /api/orders/:id/pay
    BE->>MT: Buat transaksi Snap
    MT-->>BE: snap token
    BE-->>FE: token
    FE->>U: Popup Snap
    U->>MT: Bayar (simulator sandbox)
    MT->>BE: POST /api/payments/notification (webhook)
    BE->>BE: Verifikasi signature, petakan status
    BE->>DB: Payment PAID, Order PROCESSING, riwayat status
    FE->>BE: Polling GET /api/orders/:id
    BE-->>FE: Order PROCESSING (Lunas)
```

## 3. State machine pesanan

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: checkout berhasil
    PENDING_PAYMENT --> PROCESSING: webhook settlement/capture
    PENDING_PAYMENT --> CANCELLED: user batal / expire / deny / admin batal
    PROCESSING --> SHIPPED: admin kirim (wajib resi)
    PROCESSING --> CANCELLED: admin batal (perlu refund manual)
    SHIPPED --> COMPLETED: admin tandai selesai
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### Tabel transisi pesanan

| Dari            | Ke              | Pemicu                                       | Syarat                                                                               | Efek samping                                                     |
| --------------- | --------------- | -------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| (baru)          | PENDING_PAYMENT | Checkout                                     | Stok cukup, varian aktif                                                             | Stok dikurangi, keranjang dikosongkan, riwayat dicatat           |
| PENDING_PAYMENT | PROCESSING      | Webhook                                      | Signature valid, gross_amount = total, status settlement atau capture (fraud accept) | Payment PAID, email "pembayaran berhasil", notifikasi admin      |
| PENDING_PAYMENT | CANCELLED       | User/admin batal, webhook deny/cancel/expire | —                                                                                    | Stok dikembalikan, kupon dikembalikan, transaksi Snap dibatalkan |
| PROCESSING      | SHIPPED         | Admin                                        | Nomor resi terisi                                                                    | Email "pesanan dikirim"                                          |
| PROCESSING      | CANCELLED       | Admin                                        | Alasan dicatat                                                                       | Stok dikembalikan; Payment ditandai perlu refund manual          |
| SHIPPED         | COMPLETED       | Admin                                        | —                                                                                    | Ulasan dan refund terbuka untuk item ini                         |

Transisi lain **ditolak** dengan HTTP 400. Setiap transisi dicatat di `OrderStatusHistory` (status, pelaku, waktu, catatan).

## 4. State machine pembayaran

### Diagram status pembayaran

```mermaid
stateDiagram-v2
    [*] --> PENDING: user klik bayar (Snap dibuat)
    PENDING --> PAID: webhook settlement / capture accept
    PENDING --> FAILED: webhook deny / cancel
    PENDING --> EXPIRED: webhook expire
    PAID --> REFUNDED: admin tandai refund
    FAILED --> [*]
    EXPIRED --> [*]
    REFUNDED --> [*]
```

### Tabel transisi pembayaran

| Dari    | Ke       | Pemicu                                              | Syarat                                        | Efek ke Order                                                 |
| ------- | -------- | --------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------- |
| (baru)  | PENDING  | User (`POST /api/orders/:id/pay`)                   | Order berstatus `PENDING_PAYMENT`             | Tidak ada, Order tetap `PENDING_PAYMENT`                      |
| PENDING | PAID     | Webhook `settlement`, atau `capture` + fraud accept | Signature valid, `gross_amount` = total order | `PENDING_PAYMENT` → `PROCESSING`                              |
| PENDING | FAILED   | Webhook `deny` / `cancel`                           | Signature valid                               | `PENDING_PAYMENT` → `CANCELLED` (stok dan kupon dikembalikan) |
| PENDING | EXPIRED  | Webhook `expire`                                    | Signature valid                               | `PENDING_PAYMENT` → `CANCELLED` (stok dan kupon dikembalikan) |
| PAID    | REFUNDED | Admin (menandai refund `REFUNDED`)                  | Pengajuan refund berstatus `APPROVED`         | Order tidak berubah; stok kembali hanya jika admin memilih    |

### Transisi yang diabaikan

Semua kombinasi di luar tabel di atas **tidak mengubah apa pun**. Backend tetap menyimpan payload mentah, mencatat riwayat, dan membalas 200 (aturan webhook no. 4 dan 5).

| Status Payment sekarang     | Webhook yang masuk                    | Hasil                                      |
| --------------------------- | ------------------------------------- | ------------------------------------------ |
| PAID                        | `pending`, `expire`, `deny`, `cancel` | Diabaikan, Payment dan Order tidak berubah |
| FAILED / EXPIRED / REFUNDED | Notifikasi apa pun                    | Diabaikan (status akhir)                   |
| PENDING                     | `pending` (notifikasi ulang)          | Diabaikan, tidak ada perubahan             |

Aturan webhook:

1. Verifikasi signature SHA512 dari `order_id + status_code + gross_amount + serverKey`. Gagal → 403, tanpa perubahan data.
2. Cocokkan `order_id` Midtrans dengan Payment. Tidak ditemukan → 404.
3. `gross_amount` harus sama dengan total order.
4. Pemrosesan **idempoten**: notifikasi ganda atau mundur (mis. `pending` setelah `settlement`) diabaikan.
5. Simpan payload mentah, catat riwayat, selalu balas 200 setelah diproses.

## 5. Aturan stok

- Stok dikurangi saat order dibuat dengan update bersyarat (`stock >= qty`) di dalam transaksi database.
- Stok dikembalikan tepat satu kali saat order menjadi CANCELLED (batal, gagal, kedaluwarsa).
- Stok menipis: ≤ 10 (konstanta, bisa diubah) ditandai di admin dan dashboard.
- Varian dengan stok 0 tampil "Habis" dan tidak bisa dipilih.
- Produk nonaktif tidak muncul di katalog dan tidak bisa dibeli, tetapi pesanan lama tetap menampilkan snapshot-nya.

### 5.1 Ringkasan efek stok dan kupon per peristiwa

| Peristiwa                        | Perubahan status                 | Stok                                        | Kupon                                 | Payment                                    |
| -------------------------------- | -------------------------------- | ------------------------------------------- | ------------------------------------- | ------------------------------------------ |
| Checkout berhasil                | (baru) → `PENDING_PAYMENT`       | Dikurangi (update bersyarat `stock >= qty`) | `usedCount` +1, `CouponUsage` dicatat | Belum ada                                  |
| Webhook `settlement` / `capture` | `PENDING_PAYMENT` → `PROCESSING` | Tidak berubah                               | Tidak berubah                         | `PAID`                                     |
| User batal                       | `PENDING_PAYMENT` → `CANCELLED`  | Dikembalikan                                | Kuota dikembalikan                    | Snap dibatalkan, lalu `FAILED` (webhook)   |
| Webhook `deny` / `cancel`        | `PENDING_PAYMENT` → `CANCELLED`  | Dikembalikan                                | Kuota dikembalikan                    | `FAILED`                                   |
| Webhook `expire`                 | `PENDING_PAYMENT` → `CANCELLED`  | Dikembalikan                                | Kuota dikembalikan                    | `EXPIRED`                                  |
| Admin batal (belum dibayar)      | `PENDING_PAYMENT` → `CANCELLED`  | Dikembalikan                                | Kuota dikembalikan                    | Snap dibatalkan                            |
| Admin batal (sudah dibayar)      | `PROCESSING` → `CANCELLED`       | Dikembalikan                                | Kuota dikembalikan                    | Tetap `PAID`, ditandai perlu refund manual |
| Admin kirim / tandai selesai     | `SHIPPED` / `COMPLETED`          | Tidak berubah                               | Tidak berubah                         | Tidak berubah                              |
| Refund menjadi `REFUNDED`        | Order tetap `COMPLETED`          | Dikembalikan **hanya jika admin memilih**   | Tidak berubah                         | `REFUNDED`                                 |

Stok dan kupon dikembalikan **tepat satu kali** karena `CANCELLED` adalah status akhir: percobaan pembatalan kedua (misalnya webhook `expire` yang datang setelah user batal) ditolak atau diabaikan oleh state machine.

## 6. Keranjang hybrid

```mermaid
flowchart TD
    A[Tamu menambah item] --> B[Zustand persist di localStorage]
    B --> C{Login?}
    C -- Tidak --> B
    C -- Ya --> D[POST /api/cart/merge]
    D --> E[Qty dijumlahkan per varian, dibatasi stok]
    E --> F[Keranjang server jadi sumber utama]
    F --> G[Aksi tambah/ubah/hapus memanggil API]
    G --> H[Logout: kosongkan state lokal]
```

- Harga dan stok di keranjang bersifat informasi; server menghitung ulang saat checkout.
- Item dengan varian nonaktif atau stok kurang ditandai bermasalah, bukan membuat request gagal total.

## 7. Perhitungan total

```
subtotal   = Σ (harga varian/produk × qty)
ongkir     = tarif flat kurir terpilih
diskon     = hasil kupon (0 jika tanpa kupon)
total      = subtotal + ongkir − diskon   (tidak boleh negatif)
```

Kupon PERCENT: `diskon = min(subtotal × persen / 100, maxDiscount)`. Kupon FIXED: `diskon = min(nilai, subtotal)`.

## 8. Pembatalan

| Siapa  | Kapan                            | Aturan                                                         |
| ------ | -------------------------------- | -------------------------------------------------------------- |
| User   | Hanya PENDING_PAYMENT            | Batalkan transaksi Midtrans, kembalikan stok dan kupon         |
| Admin  | PENDING_PAYMENT atau PROCESSING  | Alasan dicatat; jika sudah dibayar, tandai perlu refund manual |
| Sistem | Webhook `expire`/`deny`/`cancel` | Order otomatis CANCELLED                                       |

Pesanan SHIPPED atau COMPLETED tidak bisa dibatalkan (gunakan refund).

## 9. Kupon

| Aturan               | Detail                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| Atribut              | kode unik (huruf besar), tipe PERCENT/FIXED, nilai, minimal belanja, maksimal diskon, kuota, periode, aktif |
| Validasi             | aktif, dalam periode, kuota tersisa, subtotal ≥ minimal belanja                                             |
| Penerapan            | Di dalam transaksi checkout: diskon dihitung server, `usedCount` bertambah, `CouponUsage` dicatat           |
| Pengembalian         | Kuota dikembalikan jika order CANCELLED                                                                     |
| Satu kupon per order | Ya                                                                                                          |

## 10. Ulasan

- Syarat: item milik user, pesanan COMPLETED, belum diulas (satu ulasan per `OrderItem`).
- Rating 1–5, komentar opsional, opsi anonim (nama tampil "Anonim", selain itu "Nama D.").
- Admin dapat membalas, mengubah balasan, serta menyembunyikan/menampilkan.
- Rating produk = rata-rata ulasan tampil; ulasan tersembunyi tidak dihitung.

## 11. Refund (simulasi)

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: user ajukan (pesanan COMPLETED, ≤ 7 hari)
    REQUESTED --> APPROVED: admin setuju
    REQUESTED --> REJECTED: admin tolak (catatan wajib)
    APPROVED --> REFUNDED: admin tandai dana dikembalikan
    REJECTED --> [*]
    REFUNDED --> [*]
```

- Satu pesanan hanya boleh punya satu pengajuan aktif.
- Saat REFUNDED: Payment menjadi REFUNDED; stok dikembalikan jika admin memilih (barang kembali).
- Dana tidak benar-benar dikirim (sandbox); opsional memanggil Refund API Midtrans sandbox.
- Batas 7 hari dihitung sejak pesanan ditandai `COMPLETED`.

## 12. Pelacakan

- Status dan nomor resi diisi admin manual.
- Timeline dibentuk dari `OrderStatusHistory`: Pesanan dibuat → Pembayaran diterima → Dikirim (dengan resi) → Selesai.
- Pelacakan publik memerlukan **nomor invoice + email pemesan**; hasil menyamarkan alamat.

## 13. Notifikasi dan email

| Peristiwa            | Admin (lonceng)       | Email pembeli        |
| -------------------- | --------------------- | -------------------- |
| Order dibuat         | —                     | Konfirmasi pesanan   |
| Pembayaran berhasil  | Pesanan baru dibayar  | Pembayaran berhasil  |
| Pesanan dikirim      | —                     | Dikirim + nomor resi |
| Stok varian ≤ ambang | Stok menipis          | —                    |
| Refund diajukan      | Pengajuan refund baru | —                    |

Kegagalan kirim email tidak boleh menggagalkan transaksi (dicatat di log).

## 14. Format nomor invoice

Format: `INV-YYYY-NNNN`

| Bagian | Arti                                  | Contoh |
| ------ | ------------------------------------- | ------ |
| `INV`  | Awalan tetap                          | `INV`  |
| `YYYY` | Tahun berjalan, 4 digit               | `2026` |
| `NNNN` | Nomor urut per tahun, minimal 4 digit | `1042` |

Contoh lengkap: `INV-2026-1042`

Aturan:

1. Dibuat oleh **server** di dalam transaksi checkout, bukan oleh frontend.
2. **Unik** dan tidak pernah dipakai ulang, termasuk jika order dibatalkan atau kedaluwarsa.
3. Nomor urut **naik per tahun**: dimulai dari `0001` pada tahun baru, dan diisi angka 0 di depan sampai 4 digit. Jika melewati `9999`, panjangnya bertambah (`INV-2026-10000`).
4. Tahun dihitung menurut zona waktu **Asia/Jakarta (WIB)**.
5. Invoice menjadi pengenal pesanan di pelacakan publik (§12), bersama email pemesan.
6. Pola validasi: `^INV-\d{4}-\d{4,}$`

### order_id ke Midtrans

`order_id` Midtrans = invoice + `-` + nomor percobaan bayar, agar order yang sama bisa dibayar ulang.

| Percobaan | order_id Midtrans |
| --------- | ----------------- |
| 1         | `INV-2026-1042-1` |
| 2         | `INV-2026-1042-2` |

Untuk mendapatkan invoice dari `order_id` Midtrans (misalnya saat memproses webhook), **buang bagian setelah tanda `-` yang terakhir**: `INV-2026-1042-2` → invoice `INV-2026-1042`, percobaan ke-2.

## 15. Alur autentikasi

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant SB as Supabase Auth
    participant BE as Backend
    FE->>SB: signUp / signInWithPassword
    SB-->>FE: session (access token JWT)
    FE->>BE: POST /api/auth/sync (Authorization: Bearer)
    BE->>SB: auth.getUser(token)
    SB-->>BE: user
    BE->>BE: upsert Profile (role default USER)
    BE-->>FE: profil + role
    FE->>BE: request berikutnya dengan token
```

Role selalu dibaca dari tabel `Profile`; akun `isActive = false` ditolak.
