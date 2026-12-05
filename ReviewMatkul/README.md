# Review Matkul (Python)

Aplikasi web untuk membaca dan menulis review mata kuliah (tingkat kesulitan, beban tugas, dan gaya mengajar dosen).
Komponen utama dibangun menggunakan **Python (FastAPI + Jinja2 + SQLite)**.

## Cara Menjalankan

1. Pastikan **Python 3.10+** sudah terpasang.
2. Instal dependensi:
   ```bash
   pip install -r requirements.txt
   ```
3. Jalankan server:
   ```bash
   python run.py
   ```
4. Buka di browser: `http://127.0.0.1:8000`

Saat deploy, set `SESSION_SECRET` (string acak yang panjang) untuk menandatangani cookie session.

## Fitur

- **Cari dan filter** matkul (nama, kode, topik, atau dosen; prodi, jenis, semester), hasilnya bisa dibagikan lewat URL.
- **Review** dengan rating keseluruhan, kesulitan, beban tugas, kejelasan mengajar, keadilan nilai, dan tag.
- **Peringkat tertimbang.** Urutan "Rating tertinggi" memakai rata-rata Bayesian (`stats.weighted_rating`), jadi satu review
  bintang 5 tidak mengalahkan matkul dengan banyak review bagus. Rating yang tampil tetap rata-rata asli.
- **Bandingkan dosen** pada halaman matkul: rata-rata rating tiap dosen untuk matkul yang sama.
- **Rencana Semester** (`/rencana`, `app/planner.py`): pilih matkul yang mau diambil, lalu aplikasi menghitung total SKS,
  beban gabungan yang dibobot SKS dari review, dan memberi peringatan: melewati batas 24 SKS, terlalu banyak matkul berat,
  serta prasyarat yang bentrok (matkul dan prasyaratnya dipilih di semester yang sama). Ada tombol isi otomatis matkul wajib per prodi dan semester.
- **Kuis rekomendasi prodi ala Akinator** (`/rekomendasi`, `app/recommender.py`), dijelaskan di bawah.
- **Impor CSV** (`python -m app.importer data/contoh_matkul.csv [--dry-run]`) dengan validasi per baris dan pembatalan total jika ada satu baris yang salah.

## Kuis rekomendasi

Pengguna menjawab pernyataan soal minat dari "Nggak banget" sampai "Banget" (boleh dilewati atau kembali).
Hasilnya prodi yang paling cocok (IK, SI, atau KA) dan lima matkul pilihan yang cocok dengan minatnya.
Semua logika ada di `recommender.py` dalam fungsi murni tanpa database.

1. **Profil prodi.** Tiap prodi punya nilai 0 sampai 1 untuk enam minat: ngoding, matematika, data/AI, bisnis, sistem/jaringan, dan bekerja dengan orang.
2. **Pembaruan Bayes.** Tiap jawaban dianggap bukti, dan `posterior()` memperbarui peluang tiap prodi dengan model Naive Bayes.
3. **Pertanyaan berikutnya dipilih lewat information gain.** `next_question()` menghitung rata-rata entropi tebakan setelah tiap pertanyaan
   yang tersisa dijawab, lalu memilih yang paling menurunkan ketidakpastian. Karena itu pertanyaan berubah mengikuti jawabanmu.
4. **Berhenti saat yakin:** peluang teratas minimal 85% dengan minimal 5 jawaban dari 4 bidang berbeda, atau mencapai 8 pertanyaan.
   Satu pertanyaan penutup soal kesiapan menghadapi beban hanya memengaruhi urutan matkul pilihan.
5. **Matkul pilihan.** Sifat tiap matkul diperkirakan dari kata kunci pada nama, topik, dan deskripsinya (dicocokkan sebagai kata utuh).
   Skor = rata-rata (minat - 0,5) pada bidang yang disentuh matkul, ditambah bonus kecil jika matkul itu pilihan di prodi hasil tebakan.
   Jika pengguna tidak siap beban berat, matkul yang menurut review tergolong berat diturunkan. Matkul yang wajib di prodi hasil tebakan tidak direkomendasikan.

### Batasan yang perlu dijelaskan jujur

- **Profil prodi adalah perkiraan kami** dari deskripsi publik prodi, bukan data resmi. Nilainya ada di `PRODI_PROFILES` dan mudah diubah.
- **Kualitas rekomendasi dibatasi data.** Saat ini matkul pilihan di database hampir semuanya milik KA (16 dari 18), hanya 2 untuk IK dan 1 untuk SI,
  dan hampir semuanya belum punya review. Hasil untuk IK dan SI akan memuat matkul dari prodi lain, dan aplikasi menampilkan peringatannya.
  Melengkapi data matkul pilihan IK dan SI adalah cara paling efektif memperbaiki kuis ini.
- **Kamus kata kunci sederhana.** Beberapa matkul yang skornya sama diurutkan menurut urutan di database.
- **Persentase** adalah keyakinan model terhadap asumsinya sendiri, bukan peluang bahwa kamu akan cocok di prodi itu.
- Orang yang menjawab "Banget" untuk semua tidak bisa dibedakan. Aplikasi menampilkan peringatan jika hampir semua jawaban ekstrem.
- Rencana semester dan jawaban kuis disimpan di cookie browser (bertanda tangan, SameSite=Lax), bukan di database, dan tidak ikut berpindah antar perangkat.

## Tes

```bash
pip install -r requirements-dev.txt
pytest
```

Tes route memakai **salinan** `data/dev.db`, jadi database asli tidak pernah berubah.

## Struktur

```
run.py                    Menjalankan server
app/
  main.py                 Aplikasi FastAPI, halaman utama dan API review
  extra_routes.py         Halaman Rencana Semester dan kuis
  planner.py              Logika Rencana Semester (fungsi murni)
  recommender.py          Mesin kuis: Bayes, pemilihan pertanyaan, rekomendasi matkul pilihan (fungsi murni)
  stats.py                Rata-rata, level beban, peringkat tertimbang, tag teratas, perbandingan dosen
  queries.py              Akses database SQLite
  importer.py             Impor CSV
templates/                Halaman Jinja2 (Tailwind lewat CDN)
data/dev.db               Database SQLite
tests/                    Tes otomatis
```
