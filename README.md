# Nuansa Bening — Aplikasi Manajemen Kas, Profit Bersih & Cleaning Service

Aplikasi web khusus **Owner** berbasis **Next.js (App Router, TypeScript)**, **Tailwind CSS**, dan **Supabase (PostgreSQL + Auth + RLS)** untuk menggantikan rekap Excel dengan pemisahan **Kas Masuk** & **Kas Keluar**, kalkulasi **Profit Bersih** otomatis, serta **Buku Kas / Saldo Harian** yang selalu sinkron.

## Fitur Utama
- **Dashboard Owner:** Profit Bersih bulanan, Margin Jasa (sebelum operasional), Kas Masuk vs Kas Keluar, Saldo Kas Berjalan, Tagihan Belum Lunas, dan Reminder Perawatan H-7 / Lewat Jadwal (tombol chat WhatsApp 1 klik).
- **Kas Masuk (Terpisah):** Pelunasan/cicilan invoice (dengan proteksi anti-overpayment) & pemasukan lain.
- **Kas Keluar (Terpisah):** Kategori rapi (`Biaya Lapangan / BBM`, `Fee / Komisi Teknisi`, `Pembelian Bahan / Obat`, `Gaji Karyawan`, `Kasbon Karyawan`, `Operasional / Lainnya`) + opsional tautan ke pekerjaan agar profit per job terhitung akurat.
- **Pelanggan & Jadwal 3 Bulanan:** Otomatis menjadwalkan perawatan berikutnya 3 bulan setelah order berstatus `Selesai`.
- **Saldo Harian (Buku Kas) & Export CSV:** Rekonsiliasi harian otomatis + rincian mutasi per tanggal + ekspor CSV siap buka di Excel.
- **Keamanan:** Supabase Auth khusus Owner, Row Level Security (RLS), validasi Zod di server, header keamanan HTTP, dan Audit Log aktivitas.

---

## Cara Setup Gratis (Supabase + Vercel)

### 1. Setup Database di Supabase (Gratis)
1. Buat akun & project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, salin dan jalankan seluruh isi file `supabase/schema.sql`.
3. *(Opsional)* Jika ingin mengisi data awal dari file Excel `Rekap Nuansa Bening Desember Final.xlsx`, jalankan juga `supabase/seed.sql`.
4. Buka **Authentication → Users → Add User**, buat 1 akun Email & Password untuk **Owner**.
5. Buka **Authentication → Providers → Email**, **matikan** *Enable Sign Ups* (atau *Confirm email* sesuai kebutuhan) agar orang luar tidak bisa mendaftar akun baru.

### 2. Jalankan Lokal (Opsional)
1. Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (dari **Project Settings → API** di Supabase), dan `OWNER_EMAIL`.
3. Jalankan:
   ```bash
   npm install
   npm run dev
   ```

### 3. Deploy Gratis ke Vercel
1. Push folder project ini ke repository GitHub (jangan commit `.env.local`).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repo GitHub Anda.
3. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OWNER_EMAIL` (email akun Owner yang dibuat di Supabase)
4. Klik **Deploy**.
