# Kontrak API RUANG

Dokumen ini mendefinisikan format response, kode error, dan daftar endpoint backend. Struktur data ada di [`erd.md`](./erd.md); aturan bisnis ada di [`flow.md`](./flow.md).

## Format response

Sukses:

```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 12, "total": 40, "hasNext": true }
}
```

Gagal:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid",
    "details": [{ "path": "price", "message": "Harus ≥ 0" }]
  }
}
```

`meta` hanya ada pada endpoint berpagination. Pesan error ditulis bahasa Indonesia untuk pengguna; `code` bersifat tetap agar frontend bisa menerjemahkan lewat i18n.

## Kode error

| HTTP | `code`               | Arti                                                                               |
| ---- | -------------------- | ---------------------------------------------------------------------------------- |
| 400  | `VALIDATION_ERROR`   | Input tidak lolos Zod                                                              |
| 400  | `INVALID_TRANSITION` | Transisi status tidak diizinkan                                                    |
| 401  | `UNAUTHORIZED`       | Token hilang/invalid                                                               |
| 403  | `FORBIDDEN`          | Role tidak cukup atau akun nonaktif                                                |
| 403  | `INVALID_SIGNATURE`  | Signature webhook salah                                                            |
| 404  | `NOT_FOUND`          | Data tidak ada atau bukan milik user                                               |
| 409  | `OUT_OF_STOCK`       | Stok tidak cukup                                                                   |
| 409  | `CONFLICT`           | Duplikat/aturan bisnis dilanggar (mis. slug, kategori berisi produk, ulasan ganda) |
| 422  | `COUPON_INVALID`     | Kupon tidak memenuhi syarat (detail alasan di `details`)                           |
| 429  | `RATE_LIMITED`       | Terlalu banyak request                                                             |
| 500  | `INTERNAL_ERROR`     | Kesalahan tak terduga                                                              |

## Pagination dan filter

- Query: `page` (default 1), `limit` (default 12, maks 50).
- Urutan produk: `sort=newest|price_asc|price_desc`.
- Tanggal memakai ISO 8601; zona waktu tampilan Asia/Jakarta.

## Autentikasi

Header `Authorization: Bearer <access_token Supabase>`. Kolom **Akses**: `Publik`, `User`, `Admin`.

## Daftar endpoint

### Auth dan profil

| Method | Path             | Akses | Keterangan                       | Ticket |
| ------ | ---------------- | ----- | -------------------------------- | ------ |
| POST   | `/api/auth/sync` | User  | Buat/ambil Profile setelah login | RU-015 |
| GET    | `/api/auth/me`   | User  | Profil + role                    | RU-015 |
| PATCH  | `/api/me`        | User  | Ubah nama, telepon               | RU-054 |
| POST   | `/api/me/avatar` | User  | Upload foto profil               | RU-054 |

### Katalog (publik)

| Method | Path                        | Akses  | Keterangan                                                        | Ticket |
| ------ | --------------------------- | ------ | ----------------------------------------------------------------- | ------ |
| GET    | `/api/categories`           | Publik | Kategori + jumlah produk aktif                                    | RU-020 |
| GET    | `/api/products`             | Publik | Daftar: `search`, `category`, `maxPrice`, `sort`, `page`, `limit` | RU-020 |
| GET    | `/api/products/:slug`       | Publik | Detail + varian + gambar                                          | RU-020 |
| GET    | `/api/products/:id/reviews` | Publik | Ulasan tampil + agregat                                           | RU-059 |
| GET    | `/api/settings/public`      | Publik | Nama/logo toko, metode bayar, kurir aktif                         | RU-068 |

### Keranjang, alamat, wishlist

| Method       | Path                         | Akses | Keterangan                            | Ticket |
| ------------ | ---------------------------- | ----- | ------------------------------------- | ------ |
| GET          | `/api/cart`                  | User  | Keranjang + validasi harga/stok       | RU-030 |
| PUT          | `/api/cart/items`            | User  | Upsert item `{ variantId, quantity }` | RU-030 |
| DELETE       | `/api/cart/items/:variantId` | User  | Hapus item                            | RU-030 |
| DELETE       | `/api/cart`                  | User  | Kosongkan                             | RU-030 |
| POST         | `/api/cart/merge`            | User  | Gabung keranjang tamu                 | RU-030 |
| GET/POST     | `/api/addresses`             | User  | Daftar / tambah                       | RU-032 |
| PATCH/DELETE | `/api/addresses/:id`         | User  | Ubah / hapus                          | RU-032 |
| PATCH        | `/api/addresses/:id/default` | User  | Jadikan utama                         | RU-032 |
| GET          | `/api/wishlist`              | User  | Daftar favorit                        | RU-052 |
| POST/DELETE  | `/api/wishlist/:productId`   | User  | Tambah / hapus                        | RU-052 |

### Checkout, pembayaran, pesanan

| Method | Path                         | Akses               | Keterangan                                                   | Ticket |
| ------ | ---------------------------- | ------------------- | ------------------------------------------------------------ | ------ |
| GET    | `/api/shipping/options`      | User                | Kurir aktif + tarif                                          | RU-034 |
| POST   | `/api/coupons/validate`      | User                | `{ code, subtotal }`                                         | RU-056 |
| POST   | `/api/checkout`              | User                | Buat order                                                   | RU-036 |
| POST   | `/api/orders/:id/pay`        | User                | Buat/ambil token Snap                                        | RU-037 |
| POST   | `/api/payments/notification` | Publik (signature)  | Webhook Midtrans                                             | RU-038 |
| GET    | `/api/orders`                | User                | Daftar pesanan sendiri                                       | RU-041 |
| GET    | `/api/orders/:id`            | User                | Detail + riwayat                                             | RU-041 |
| POST   | `/api/orders/:id/cancel`     | User                | Batalkan (hanya PENDING_PAYMENT)                             | RU-041 |
| GET    | `/api/orders/track`          | Publik (rate limit) | `?invoice=&email=`                                           | RU-055 |
| POST   | `/api/orders/:id/refund`     | User                | Ajukan refund                                                | RU-070 |
| POST   | `/api/products/:id/reviews`  | User                | Tulis ulasan `{ orderItemId, rating, comment, isAnonymous }` | RU-059 |

Catatan implementasi: daftarkan route `GET /api/orders/track` **sebelum** `GET /api/orders/:id` agar kata `track` tidak terbaca sebagai `:id`.

### Admin

Semua endpoint di bagian ini hanya untuk role `ADMIN`.

| Method           | Path                                  | Akses | Keterangan                          | Ticket |
| ---------------- | ------------------------------------- | ----- | ----------------------------------- | ------ |
| GET/POST         | `/api/admin/categories`               | Admin | Daftar / tambah                     | RU-024 |
| PATCH/DELETE     | `/api/admin/categories/:id`           | Admin | Ubah / hapus                        | RU-024 |
| POST/DELETE      | `/api/admin/uploads`                  | Admin | Upload / hapus gambar               | RU-025 |
| GET/POST         | `/api/admin/products`                 | Admin | Daftar / tambah                     | RU-026 |
| GET/PATCH/DELETE | `/api/admin/products/:id`             | Admin | Detail / ubah / hapus-nonaktifkan   | RU-026 |
| PATCH            | `/api/admin/products/:id/active`      | Admin | Toggle aktif                        | RU-026 |
| GET              | `/api/admin/orders`                   | Admin | Daftar + filter                     | RU-043 |
| GET              | `/api/admin/orders/:id`               | Admin | Detail                              | RU-043 |
| PATCH            | `/api/admin/orders/:id/status`        | Admin | `{ status, trackingNumber? }`       | RU-043 |
| POST             | `/api/admin/orders/:id/cancel`        | Admin | Batalkan + restock                  | RU-043 |
| GET              | `/api/admin/customers`                | Admin | Daftar pelanggan                    | RU-063 |
| GET/PATCH        | `/api/admin/customers/:id`            | Admin | Detail / aktif-nonaktif             | RU-063 |
| GET/POST         | `/api/admin/coupons`                  | Admin | Daftar / tambah                     | RU-056 |
| PATCH/DELETE     | `/api/admin/coupons/:id`              | Admin | Ubah / hapus                        | RU-056 |
| GET              | `/api/admin/reviews`                  | Admin | Daftar ulasan                       | RU-059 |
| PATCH            | `/api/admin/reviews/:id/reply`        | Admin | Balas/ubah balasan                  | RU-059 |
| PATCH            | `/api/admin/reviews/:id/visibility`   | Admin | Sembunyikan/tampilkan               | RU-059 |
| GET              | `/api/admin/dashboard/summary`        | Admin | Kartu statistik                     | RU-064 |
| GET              | `/api/admin/dashboard/sales`          | Admin | `?range=daily \| weekly \| monthly` | RU-064 |
| GET              | `/api/admin/dashboard/top-products`   | Admin | Produk terlaris                     | RU-064 |
| GET              | `/api/admin/dashboard/low-stock`      | Admin | Stok menipis                        | RU-064 |
| GET              | `/api/admin/dashboard/recent-orders`  | Admin | Pesanan terbaru                     | RU-064 |
| GET              | `/api/admin/notifications`            | Admin | Daftar + jumlah belum dibaca        | RU-066 |
| PATCH            | `/api/admin/notifications/:id/read`   | Admin | Tandai dibaca (juga `read-all`)     | RU-066 |
| GET/PATCH        | `/api/admin/settings/profile`         | Admin | Profil toko                         | RU-067 |
| PATCH            | `/api/admin/settings/couriers/:id`    | Admin | Aktif/tarif kurir                   | RU-068 |
| PATCH            | `/api/admin/settings/payment-methods` | Admin | Toggle metode bayar                 | RU-068 |
| GET              | `/api/admin/search`                   | Admin | `?q=` pesanan dan produk            | RU-069 |
| GET              | `/api/admin/refunds`                  | Admin | Daftar pengajuan                    | RU-070 |
| PATCH            | `/api/admin/refunds/:id`              | Admin | Setujui/tolak/tandai refunded       | RU-070 |

## Contoh payload penting

`POST /api/checkout`

```json
{
  "addressId": "clx...",
  "courierCode": "jne-reg",
  "paymentMethod": "bank_transfer",
  "couponCode": "HEMAT10"
}
```

Response: order dengan `invoiceNo`, `items`, `subtotal`, `shippingCost`, `discount`, `total`, `status: "PENDING_PAYMENT"`.

`POST /api/orders/:id/pay` → `{ "token": "snap-token", "redirectUrl": "https://..." }`

`PATCH /api/admin/orders/:id/status`

```json
{ "status": "SHIPPED", "trackingNumber": "JNE1234567890" }
```

`POST /api/admin/products` (ringkas)

```json
{
  "name": "Mug Stoneware Matte",
  "description": "...",
  "categoryId": "clx...",
  "price": 185000,
  "comparePrice": 220000,
  "variantLabel": "Warna",
  "variants": [
    { "name": "Off-White", "stock": 20 },
    { "name": "Sand", "stock": 22 }
  ],
  "images": [{ "url": "https://...", "storagePath": "products/abc.webp" }],
  "isActive": true
}
```
