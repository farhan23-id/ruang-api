# Catatan Belajar Supabase (RU-007)

Supabase dipakai di RUANG untuk tiga hal: **Auth** (akun dan login), **PostgreSQL** (database), dan **Storage** (file gambar).

## 1. JWT (JSON Web Token)

- JWT adalah token tanda sudah login. Supabase menerbitkannya setelah `signInWithPassword` berhasil (field `access_token`) dan menandatanganinya, sehingga tidak bisa dipalsukan.
- Alur di RUANG: frontend login ke Supabase → dapat token → kirim ke Express lewat header `Authorization: Bearer <token>` → Express memanggil `supabase.auth.getUser(token)`.
- `getUser(token)` meminta server Auth Supabase memeriksa tanda tangan token dan memastikan akunnya masih ada. Express tidak boleh langsung percaya email atau id yang dikirim frontend, karena nilai itu bisa dikarang.
- Jangan mencetak atau menyimpan token di log.

## 2. Kunci API: anon vs service role

| Kunci                                              | Aman di browser? | Dipakai di   | Catatan                                      |
| -------------------------------------------------- | ---------------- | ------------ | -------------------------------------------- |
| anon key (di dashboard baru: _publishable key_)    | Ya               | Frontend     | Kemampuannya dibatasi oleh RLS               |
| service role key (di dashboard baru: _secret key_) | **Tidak**        | Backend saja | Melewati RLS, akses penuh. Tidak boleh bocor |

Env di `ruang-api`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Nilai asli hanya di `.env` (tidak di-commit); `.env.example` hanya berisi nama variabel.

## 3. Connection string PostgreSQL

| Variabel       | Jenis                     | Port | Dipakai oleh                                                          |
| -------------- | ------------------------- | ---- | --------------------------------------------------------------------- |
| `DATABASE_URL` | Pooler (transaction mode) | 6543 | Aplikasi Express saat runtime (akan disambungkan di tiket berikutnya) |
| `DIRECT_URL`   | Direct                    | 5432 | Prisma CLI (`migrate`, dll.)                                          |

- Pooler membagi koneksi untuk banyak query singkat. Migrasi butuh koneksi langsung yang utuh.
- Di Prisma 7, URL untuk CLI diatur di file config (`prisma7.config.ts`, `datasource.url`), yang saat ini diarahkan ke `DIRECT_URL`.
- Karakter khusus di password (misalnya `/`, `@`, `,`) harus di-URL-encode, atau gunakan password yang hanya berisi huruf dan angka.
- Pengecekan koneksi: `npx prisma migrate status`.

## 4. Row Level Security (RLS)

- RLS adalah aturan akses per baris di tabel PostgreSQL. Jika RLS aktif dan tidak ada policy, akses lewat API publik Supabase (anon key dari browser) ditolak.
- Semua akses data RUANG lewat Express memakai Prisma dengan role database `postgres`, yang biasanya melewati RLS, jadi aplikasi tidak terpengaruh.
- Tindak lanjut: setiap tabel baru yang dibuat lewat migrasi Prisma perlu RLS diaktifkan (tanpa policy) agar akses langsung dari browser tertutup.

## 5. Storage (bucket)

| Bucket           | Akses                                     | Isi                  |
| ---------------- | ----------------------------------------- | -------------------- |
| `product-images` | Public (siapa pun bisa membaca lewat URL) | Foto produk          |
| `avatars`        | Private (default)                         | Foto profil pengguna |

- Bucket private diakses lewat policy atau signed URL (URL sementara). Express (service role) bisa mengunggah dan membuat signed URL.
- Pengaturan batas ukuran dan jenis file belum dibuat.

## 6. Setup dan percobaan Auth

- Email auth aktif. **Confirm email** dimatikan hanya untuk belajar; wajib diaktifkan lagi sebelum rilis.
- Site URL: `http://localhost:3000`; Redirect URLs: `http://localhost:3000/**`.
- Skrip percobaan (`signUp`, `signInWithPassword`, `getUser(token)`) berhasil. `signUp` dengan email yang sudah terdaftar memberi error `User already registered`, tetapi `signIn` tetap berhasil.

## 7. Keamanan

- `.env` tidak boleh ter-commit; kunci dan password database hanya di `.env`.
- Password database jangan ditulis di kode, terminal, atau chat.
- Service role key tidak boleh sampai ke frontend.
