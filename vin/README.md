# Review Matkul

Aplikasi web untuk mencari mata kuliah dan membaca atau menulis review dari mahasiswa.
Dibuat dengan Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide, Prisma, dan SQLite.

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install          # juga menjalankan `prisma generate`
npm run db:setup     # membuat database SQLite (prisma/dev.db) dan mengisi data contoh
npm run dev          # buka http://localhost:3000
```

File `.env` sudah berisi `DATABASE_URL="file:./dev.db"`, jadi tidak ada yang perlu diatur.

| Perintah | Fungsi |
| --- | --- |
| `npm run db:setup` | Membuat tabel lalu mengisi data contoh |
| `npm run db:seed` | Mengisi ulang data contoh (menghapus data lama) |
| `npm run db:reset` | Menghapus database, membuat ulang tabel, lalu seed |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |

## Tentang data contoh

- Enam matkul semester 1 Ilmu Komputer (kode, nama, SKS) sesuai yang tampil di https://course.csui.dev.
- Matkul lain memakai nama dari halaman itu, tetapi **kode, semester, dan penempatan prodi hanyalah contoh**.
  Ganti dengan data resmi dari fakultas sebelum dipakai sungguhan (edit `prisma/seed.ts` atau impor dari CSV).
- **Semua dosen dan review fiktif.**

## Struktur proyek

```
review-matkul/
├─ prisma/
│  ├─ schema.prisma            Course, CourseProgram, Lecturer, Review
│  └─ seed.ts                  Data contoh
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx            Layout, font, skrip tema gelap/terang
│  │  ├─ page.tsx              Beranda: pencarian, filter, daftar matkul
│  │  ├─ loading.tsx, error.tsx, not-found.tsx
│  │  ├─ courses/[id]/         Detail matkul + review (page.tsx, loading.tsx)
│  │  ├─ api/courses/route.ts                 POST  tambah matkul
│  │  ├─ api/courses/[id]/reviews/route.ts    POST  kirim review
│  │  └─ api/reviews/[id]/helpful/route.ts    POST  tombol "Membantu"
│  ├─ components/              CourseCard, CourseGrid, FilterBar, ReviewForm, AddCourseForm,
│  │                           Modal, StarRating, StarInput, WorkloadBadge, RatingBreakdown, ...
│  └─ lib/
│     ├─ constants.ts          Prodi, tag, opsi sort, daftar semester
│     ├─ filters.ts            Query string -> filter tervalidasi
│     ├─ queries.ts            Pencarian dan pengurutan matkul, detail matkul
│     ├─ stats.ts              Rata-rata rating dan level Santai/Sedang/Berat
│     ├─ validation.ts         Skema zod (dipakai di browser dan server)
│     └─ rate-limit.ts, prisma.ts, format.ts, cn.ts, ui.ts
└─ tailwind.config.ts, globals.css   Token warna terang/gelap
```

## Cara kerja singkat

- **Filter ada di URL** (`/?q=ayu&prodi=IK&type=WAJIB&semester=3&sort=chill`), sehingga hasil pencarian bisa dibagikan.
  Halaman dirender di server; skeleton tampil saat hasil dimuat.
- **Pencarian** mencocokkan nama, kode, topik, dan nama dosen.
- **Prodi, jenis, dan semester** disimpan per baris di `CourseProgram`. Satu matkul bisa wajib di IK semester 3
  dan pilihan di SI (padanan format CSV lama `IK:3;KA:1`).
- **Badge beban** = rata-rata nilai kesulitan dan beban tugas: di bawah 2,5 Santai, di bawah 3,5 Sedang, sisanya Berat.
  "Paling santai" mengurutkan berdasarkan nilai yang sama.
- **Validasi** memakai skema zod yang sama di form (pesan error langsung) dan di API (tidak bisa dilewati).
- Matkul yang ditambahkan pengguna ditandai **Belum diverifikasi** sampai kamu mengubah `verified` di database.

## Pindah ke PostgreSQL / Supabase

SQLite cocok untuk lokal. Untuk deploy ke Vercel atau hosting serverless lain, pakai PostgreSQL karena file SQLite tidak awet di sana.

1. Di `prisma/schema.prisma`, ubah `provider = "sqlite"` menjadi `provider = "postgresql"`.
   Untuk Supabase, tambahkan juga `directUrl = env("DIRECT_URL")` pada blok `datasource`.
2. Isi `DATABASE_URL` (dan `DIRECT_URL`) di `.env` dengan connection string dari Supabase.
3. Di `src/lib/queries.ts` dan `src/app/api/courses/[id]/reviews/route.ts`, tambahkan `mode: "insensitive"` pada
   setiap filter `contains` agar pencarian tidak peka huruf besar/kecil (SQLite sudah begitu secara bawaan, PostgreSQL tidak).
4. Jalankan `npx prisma db push` lalu `npm run db:seed`.

## Yang belum ada (sengaja, untuk versi awal)

- **Tidak ada login.** Siapa pun bisa menulis review. Sebelum dibuka ke publik, tambahkan login email kampus
  (misalnya Supabase Auth atau Auth.js) supaya review berasal dari mahasiswa sungguhan.
- **Tidak ada moderasi.** Review tentang dosen bernama sebaiknya bisa dilaporkan dan ditinjau, mengingat UU ITE dan UU PDP.
- **Pembatas request ada di memori** (`src/lib/rate-limit.ts`). Cukup untuk satu server; ganti dengan Redis atau Upstash bila ada banyak instance.
- **Tombol "Membantu"** hanya mencegah suara ganda per browser (via localStorage). Tanpa akun, ini tidak bisa dibuat kedap penyalahgunaan.
- Daftar matkul diurutkan di sisi aplikasi, bukan di SQL. Aman untuk ratusan matkul; untuk ribuan, pindahkan agregasi ke query.
- Font (Bricolage Grotesque dan Instrument Sans) dimuat dari Google Fonts. Tanpa internet, tampilan memakai font sistem.
