# ruang-api

Backend API untuk e-commerce RUANG, dibangun dengan Express, TypeScript, dan Prisma.

## Prasyarat

- Node.js LTS
- npm
- Git

## Menjalankan di lokal

1. Clone repo dan masuk ke foldernya.
2. Pasang dependency: `npm install`
3. Salin contoh env: `cp .env.example .env`, lalu isi nilainya.
4. Jalankan server: `npm run dev`
5. Cek server hidup: `curl -i http://localhost:4000/health` (harus 200).

## Script

- `npm run dev`: server development (`tsx watch`)
- `npm run build`: kompilasi TypeScript ke `dist/`
- `npm run start`: jalankan hasil build
- `npm run lint`: cek kualitas kode (ESLint)
- `npm run typecheck`: cek tipe tanpa menghasilkan file
- `npm run format`: rapikan kode (Prettier)
- `npm run format:check`: cek format tanpa mengubah file

## Struktur folder

Lihat `docs/` dan dokumen struktur folder tim. Kerangka lengkap diisi bertahap oleh tiket fitur.

## Membuat akun admin

1. Isi `ADMIN_EMAIL`, `ADMIN_PASSWORD` (minimal 8 karakter), dan `ADMIN_NAME` di `.env`.
2. Jalankan:

   ```bash
   npm run admin:create
   ```

Catatan:

- Aman dijalankan berulang kali.
- Mengganti `ADMIN_PASSWORD` tidak mengubah password akun yang sudah admin.
- Jika email sudah terdaftar dengan password lain, script berhenti tanpa mengubah role.
- Script memakai service role key. Jalankan hanya di lingkungan tepercaya dan jangan commit `.env`.
