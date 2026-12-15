# ERD RUANG

Dokumen ini mendefinisikan entitas database, relasi, enum, indeks, dan aturan relasi. Kontrak endpoint ada di [`api.md`](./api.md); aturan bisnis dan state machine ada di [`flow.md`](./flow.md).

## Diagram

```mermaid
erDiagram
    Profile ||--o{ Address : has
    Profile ||--o| Cart : owns
    Profile ||--o{ Wishlist : saves
    Profile |o--o{ Order : places
    Profile ||--o{ Review : writes
    Profile ||--o{ Refund : requests
    Category ||--o{ Product : contains
    Product ||--|{ ProductVariant : has
    Product ||--o{ ProductImage : has
    Product ||--o{ Wishlist : "saved in"
    Product ||--o{ Review : receives
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : "in"
    Order ||--|{ OrderItem : contains
    Order ||--o{ Payment : "paid by"
    Order ||--o{ OrderStatusHistory : logs
    Order ||--o| Refund : "may have"
    Order }o--o| Coupon : uses
    Order ||--o| CouponUsage : records
    Coupon ||--o{ CouponUsage : "used in"
    OrderItem ||--o| Review : "reviewed by"
    ProductVariant ||--o{ OrderItem : "snapshot of"
```

`Courier`, `Notification`, dan `StoreSetting` berdiri sendiri (tanpa relasi Prisma; kurir direferensikan lewat kode dan disalin sebagai snapshot ke Order).

## Enum

| Enum               | Nilai                                                                |
| ------------------ | -------------------------------------------------------------------- |
| `Role`             | `USER`, `ADMIN`                                                      |
| `OrderStatus`      | `PENDING_PAYMENT`, `PROCESSING`, `SHIPPED`, `COMPLETED`, `CANCELLED` |
| `PaymentStatus`    | `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`                   |
| `CouponType`       | `PERCENT`, `FIXED`                                                   |
| `RefundStatus`     | `REQUESTED`, `APPROVED`, `REJECTED`, `REFUNDED`                      |
| `ActorType`        | `SYSTEM`, `USER`, `ADMIN`                                            |
| `NotificationType` | `NEW_ORDER_PAID`, `LOW_STOCK`, `REFUND_REQUESTED`                    |

## Entitas dan field

Konvensi: `id` bertipe `String @id @default(cuid())` kecuali Profile (UUID dari Supabase). Semua tabel punya `createdAt`; yang bisa diubah punya `updatedAt`. Uang = `Int` (Rupiah).

**Profile** (ticket RU-009)

| Field     | Tipe             | Catatan                      |
| --------- | ---------------- | ---------------------------- |
| id        | String (UUID) PK | Sama dengan id user Supabase |
| email     | String unique    |                              |
| fullName  | String           |                              |
| phone     | String?          |                              |
| avatarUrl | String?          |                              |
| role      | Role             | default `USER`               |
| isActive  | Boolean          | default `true`               |

**Address** (RU-009/032): `id`, `userId` → Profile, `label`, `recipientName`, `phone`, `fullAddress`, `city`, `postalCode`, `isDefault`.

**Category** (RU-009): `id`, `name`, `slug` unique.

**Product** (RU-009)

| Field                            | Tipe        | Catatan                                  |
| -------------------------------- | ----------- | ---------------------------------------- |
| categoryId                       | FK Category |                                          |
| name, slug (unique), description | String      |                                          |
| price                            | Int         | Harga jual                               |
| comparePrice                     | Int?        | Harga coret, harus > price               |
| variantLabel                     | String      | default "Varian"; mis. "Warna", "Ukuran" |
| isActive                         | Boolean     | default true                             |

**ProductVariant**: `id`, `productId`, `name` (mis. "Off-White", "39", "Lainnya"), `stock` Int ≥ 0, `position` Int. Unik: (`productId`, `name`).

**ProductImage**: `id`, `productId`, `url`, `storagePath`, `position`. Maks 5 per produk (validasi aplikasi).

**Cart** (RU-030): `id`, `userId` unique. **CartItem**: `id`, `cartId`, `variantId`, `quantity` ≥ 1. Unik: (`cartId`, `variantId`).

**Wishlist** (RU-052): `id`, `userId`, `productId`. Unik: (`userId`, `productId`).

**Courier** (RU-033): `id`, `code` unique (mis. `jne-reg`), `name`, `flatRate` Int, `estimate` (mis. "2–3 hari"), `isActive`.

**Order** (RU-033)

| Field                                             | Tipe          | Catatan                            |
| ------------------------------------------------- | ------------- | ---------------------------------- |
| invoiceNo                                         | String unique | `INV-YYYY-NNNN`                    |
| userId                                            | FK Profile?   | Nullable (persiapan checkout tamu) |
| status                                            | OrderStatus   |                                    |
| subtotal, shippingCost, discount, total           | Int           |                                    |
| couponId                                          | FK Coupon?    |                                    |
| courierCode, courierName                          | String        | Snapshot                           |
| trackingNumber                                    | String?       | Diisi admin                        |
| recipientName, recipientPhone, recipientEmail     | String        | Snapshot                           |
| shippingAddress, shippingCity, shippingPostalCode | String        | Snapshot                           |
| note                                              | String?       |                                    |
| completedAt                                       | DateTime?     | Dipakai untuk batas refund 7 hari  |

**OrderItem**: `id`, `orderId`, `variantId?` (SetNull jika varian dihapus), `productId?`, `productName`, `variantName`, `price`, `quantity`, `imageUrl` (semua snapshot).

**Payment**: `id`, `orderId`, `midtransOrderId` unique, `method`, `status`, `grossAmount`, `snapToken`, `redirectUrl?`, `rawNotification Json?`, `attempt` Int, `paidAt?`, `expiresAt?`.

**OrderStatusHistory**: `id`, `orderId`, `status`, `actorType`, `actorId?`, `note?`, `createdAt`.

**Coupon** (RU-056): `id`, `code` unique, `type`, `value`, `minPurchase` default 0, `maxDiscount?`, `quota`, `usedCount`, `startsAt`, `expiresAt`, `isActive`. **CouponUsage**: `id`, `couponId`, `orderId` unique, `userId`, `discountAmount`.

**Review** (RU-059): `id`, `productId`, `userId`, `orderItemId` unique, `rating` 1–5, `comment?`, `isAnonymous`, `isHidden`, `adminReply?`, `repliedAt?`.

**Refund** (RU-070): `id`, `orderId` (satu aktif), `userId`, `reason`, `status`, `adminNote?`, `amount`, `restock` Boolean.

**Notification** (RU-066): `id`, `type`, `title`, `body`, `link`, `readAt?`.

**StoreSetting** (RU-067/068): satu baris (`id = 1`): `storeName`, `contactEmail`, `phone`, `logoUrl?`, `paymentMethods Json` (`{ bankTransfer, qris, card }`), `lowStockThreshold` default 10.

## Indeks dan constraint penting

| Tabel          | Indeks/constraint                                                                | Alasan                                  |
| -------------- | -------------------------------------------------------------------------------- | --------------------------------------- |
| Product        | unique `slug`; index (`categoryId`, `isActive`); index `createdAt`               | Detail via slug, filter, urutan terbaru |
| Product        | index `name` (opsional, `pg_trgm` bila perlu)                                    | Pencarian nama                          |
| ProductVariant | unique (`productId`, `name`); check `stock >= 0`                                 | Cegah stok negatif                      |
| Order          | unique `invoiceNo`; index (`userId`, `createdAt`); index (`status`, `createdAt`) | Daftar pesanan user/admin               |
| Payment        | unique `midtransOrderId`; index `orderId`                                        | Pencarian saat webhook                  |
| Wishlist       | unique (`userId`, `productId`)                                                   | Tanpa duplikat                          |
| CartItem       | unique (`cartId`, `variantId`)                                                   | Tanpa baris ganda                       |
| Review         | unique `orderItemId`                                                             | Satu ulasan per item                    |
| CouponUsage    | unique `orderId`                                                                 | Satu kupon per order                    |
| Coupon         | unique `code`                                                                    |                                         |

Catatan: Prisma tidak mendukung `CHECK` constraint langsung di `schema.prisma`. Constraint seperti `stock >= 0`, `quantity >= 1`, `rating BETWEEN 1 AND 5`, dan `comparePrice > price` ditambahkan lewat SQL manual di file migration (dikerjakan di tiket schema).

## Aturan relasi (onDelete)

- `Profile` → `Address`, `Cart`, `Wishlist`: Cascade.
- `Product` → `ProductVariant`, `ProductImage`: Cascade (tetapi produk yang pernah dipesan hanya dinonaktifkan).
- `Order` → `OrderItem`, `Payment`, `OrderStatusHistory`: Cascade.
- `OrderItem.variantId`/`productId`: SetNull (data historis tetap lewat snapshot).
- `Category` → `Product`: Restrict (kategori berisi produk tidak bisa dihapus).

## Catatan RLS Supabase

Aktifkan Row Level Security pada semua tabel aplikasi **tanpa policy**. Karena akses data hanya lewat Express (service role/koneksi Prisma), akses langsung dari browser menjadi tertutup.
