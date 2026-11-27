/**
 * Data contoh supaya aplikasi langsung terisi.
 *
 * - Enam matkul semester 1 IK (kode, nama, SKS) diambil dari https://course.csui.dev.
 * - Matkul lain memakai nama dari halaman yang sama, tetapi kode, semester, dan penempatan prodi-nya
 *   hanya contoh. Ganti dengan data resmi dari kampus sebelum dipakai sungguhan.
 * - Semua dosen dan review di bawah ini fiktif.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Placement = [prodi: string, type: "WAJIB" | "PILIHAN", semester: number | null];

type SeedCourse = {
  code: string;
  name: string;
  sks: number;
  description: string;
  topics: string[];
  programs: Placement[];
  prerequisites: string[]; // kode matkul
  lecturers: string[];
};

const courses: SeedCourse[] = [
  {
    code: "CSGE601020",
    name: "Dasar-Dasar Pemrograman 1",
    sks: 4,
    description:
      "Pengenalan pemrograman dan cara berpikir komputasional. Mahasiswa belajar menulis program kecil dengan bahasa pemrograman tingkat tinggi, lengkap dengan lab mingguan dan tugas pemrograman.",
    topics: ["Variabel dan tipe data", "Percabangan dan perulangan", "Fungsi", "List dan string", "Rekursi dasar"],
    programs: [["IK", "WAJIB", 1], ["SI", "WAJIB", 1], ["KA", "WAJIB", 1]],
    prerequisites: [],
    lecturers: ["Bu Ayu", "Pak Bima"],
  },
  {
    code: "CSGE601012",
    name: "Kalkulus 1",
    sks: 3,
    description: "Limit, turunan, dan integral fungsi satu peubah beserta penerapannya.",
    topics: ["Limit dan kekontinuan", "Turunan", "Aplikasi turunan", "Integral tentu dan tak tentu"],
    programs: [["IK", "WAJIB", 1], ["KA", "WAJIB", 1]],
    prerequisites: [],
    lecturers: ["Pak Dimas"],
  },
  {
    code: "UIGE600004",
    name: "Mata Kuliah Pengembangan Kepribadian (MPK) Agama",
    sks: 2,
    description: "Mata kuliah umum universitas tentang nilai dan etika dalam kehidupan bermasyarakat.",
    topics: ["Etika", "Diskusi kelompok"],
    programs: [["IK", "WAJIB", 1], ["SI", "WAJIB", 1], ["KA", "WAJIB", 1]],
    prerequisites: [],
    lecturers: [],
  },
  {
    code: "UIGE600003",
    name: "Mata Kuliah Pengembangan Kepribadian (MPK) Bahasa Inggris",
    sks: 2,
    description: "Penguatan kemampuan membaca, menulis, dan presentasi akademik dalam bahasa Inggris.",
    topics: ["Academic writing", "Presentasi", "Reading"],
    programs: [["IK", "WAJIB", 1], ["SI", "WAJIB", 1], ["KA", "WAJIB", 1]],
    prerequisites: [],
    lecturers: [],
  },
  {
    code: "CSGE601010",
    name: "Matematika Diskret 1",
    sks: 3,
    description:
      "Landasan matematika untuk ilmu komputer: logika, himpunan, relasi, fungsi, dan teknik pembuktian.",
    topics: ["Logika proposisi", "Himpunan dan relasi", "Induksi matematika", "Kombinatorika dasar"],
    programs: [["IK", "WAJIB", 1], ["KA", "WAJIB", 1]],
    prerequisites: [],
    lecturers: ["Bu Citra"],
  },
  {
    code: "CSCM601150",
    name: "Pengantar Sistem Digital",
    sks: 4,
    description: "Gerbang logika, aljabar Boolean, rangkaian kombinasional dan sekuensial, serta praktikum rangkaian.",
    topics: ["Aljabar Boolean", "Rangkaian kombinasional", "Flip-flop", "Praktikum"],
    programs: [["IK", "WAJIB", 1]],
    prerequisites: [],
    lecturers: ["Pak Eko"],
  },
  {
    code: "CSGE602021",
    name: "Dasar-Dasar Pemrograman 2",
    sks: 4,
    description: "Lanjutan DDP1 dengan pemrograman berorientasi objek, struktur data dasar, dan GUI sederhana.",
    topics: ["Object-oriented programming", "Inheritance", "Exception", "GUI", "Struktur data dasar"],
    programs: [["IK", "WAJIB", 2], ["SI", "WAJIB", 2], ["KA", "WAJIB", 2]],
    prerequisites: ["CSGE601020"],
    lecturers: ["Bu Ayu"],
  },
  {
    code: "CSGE602013",
    name: "Kalkulus 2",
    sks: 3,
    description: "Teknik integrasi, deret, serta fungsi dengan banyak peubah.",
    topics: ["Teknik integrasi", "Deret tak hingga", "Turunan parsial", "Integral lipat"],
    programs: [["IK", "WAJIB", 2], ["KA", "WAJIB", 2]],
    prerequisites: ["CSGE601012"],
    lecturers: ["Pak Dimas"],
  },
  {
    code: "CSCM602055",
    name: "Pengantar Organisasi Komputer",
    sks: 4,
    description: "Arsitektur komputer tingkat rendah: representasi data, set instruksi, assembly, dan memori.",
    topics: ["Assembly", "Set instruksi", "Hierarki memori", "Pipeline"],
    programs: [["IK", "WAJIB", 2]],
    prerequisites: ["CSCM601150"],
    lecturers: ["Pak Eko"],
  },
  {
    code: "CSGE603015",
    name: "Statistika dan Probabilitas",
    sks: 3,
    description: "Peluang, peubah acak, distribusi, estimasi, dan uji hipotesis untuk data.",
    topics: ["Peluang", "Distribusi", "Estimasi", "Uji hipotesis", "Regresi sederhana"],
    programs: [["IK", "WAJIB", 3], ["KA", "WAJIB", 3], ["SI", "WAJIB", 3]],
    prerequisites: ["CSGE601012", "CSGE601010"],
    lecturers: ["Bu Fitri"],
  },
  {
    code: "CSGE603028",
    name: "Pemrograman Berbasis Platform",
    sks: 3,
    description: "Pengembangan aplikasi web dan layanan di atas framework modern, termasuk kerja tim dan deployment.",
    topics: ["HTTP dan REST", "Framework web", "Basis data dalam aplikasi", "Deployment", "Proyek kelompok"],
    programs: [["IK", "WAJIB", 3], ["SI", "WAJIB", 4]],
    prerequisites: ["CSGE601020"],
    lecturers: ["Pak Bima"],
  },
  {
    code: "CSGE603011",
    name: "Teori Bahasa & Automata",
    sks: 3,
    description: "Bahasa formal, automata hingga, tata bahasa bebas konteks, dan mesin Turing.",
    topics: ["DFA dan NFA", "Ekspresi reguler", "CFG", "Pushdown automata", "Mesin Turing"],
    programs: [["IK", "WAJIB", 4], ["KA", "WAJIB", 4]],
    prerequisites: ["CSGE601010"],
    lecturers: ["Bu Citra"],
  },
  {
    code: "CSGE604031",
    name: "Sistem Basis Data",
    sks: 4,
    description: "Pemodelan data, SQL, normalisasi, transaksi, dan perancangan basis data untuk aplikasi.",
    topics: ["ER diagram", "SQL", "Normalisasi", "Transaksi", "Indexing"],
    programs: [["IK", "WAJIB", 4], ["SI", "WAJIB", 3]],
    prerequisites: ["CSGE602021"],
    lecturers: ["Bu Hana"],
  },
  {
    code: "CSGE605041",
    name: "Jaringan Komputer",
    sks: 3,
    description: "Model berlapis TCP/IP, routing, transport, dan keamanan jaringan dasar dengan praktikum.",
    topics: ["TCP/IP", "Routing", "Transport layer", "Socket programming"],
    programs: [["IK", "WAJIB", 5], ["SI", "PILIHAN", null]],
    prerequisites: ["CSGE601020"],
    lecturers: ["Pak Gani"],
  },
  {
    code: "CSCM606071",
    name: "Kriptografi dan Keamanan Informasi",
    sks: 3,
    description: "Dasar kriptografi simetris dan asimetris, fungsi hash, serta prinsip keamanan sistem informasi.",
    topics: ["Cipher klasik", "AES dan RSA", "Hash", "Tanda tangan digital"],
    programs: [["IK", "PILIHAN", null], ["KA", "PILIHAN", null]],
    prerequisites: ["CSGE601010"],
    lecturers: ["Pak Gani"],
  },
  {
    code: "CSAI605061",
    name: "Pembelajaran Mesin",
    sks: 3,
    description:
      "Konsep dasar machine learning: regresi, klasifikasi, clustering, evaluasi model, dan pengantar jaringan saraf.",
    topics: ["Regresi", "Klasifikasi", "Clustering", "Evaluasi model", "Neural network"],
    programs: [["KA", "WAJIB", 5], ["IK", "PILIHAN", null]],
    prerequisites: ["CSGE603015"],
    lecturers: ["Bu Hana", "Pak Indra"],
  },
  {
    code: "CSIS604051",
    name: "Analisis Proses Bisnis",
    sks: 3,
    description: "Memodelkan, menganalisis, dan memperbaiki proses bisnis organisasi dengan notasi BPMN.",
    topics: ["BPMN", "Wawancara stakeholder", "Perbaikan proses", "Studi kasus"],
    programs: [["SI", "WAJIB", 4]],
    prerequisites: [],
    lecturers: ["Bu Julia"],
  },
];

type SeedReview = {
  course: string; // kode matkul
  lecturer: string | null;
  author: string | null; // null = anonim
  semester: string;
  overall: number;
  difficulty: number;
  workload: number;
  teaching: number | null;
  grading: number | null;
  tags: string[];
  body: string;
  helpful: number;
  daysAgo: number;
};

const reviews: SeedReview[] = [
  // Dasar-Dasar Pemrograman 1
  {
    course: "CSGE601020", lecturer: "Bu Ayu", author: null, semester: "Ganjil 2025/2026",
    overall: 5, difficulty: 3, workload: 4, teaching: 5, grading: 4,
    tags: ["CodingHeavy", "DosenEnak", "BanyakTugas"],
    body: "Bu Ayu jelasinnya pelan-pelan dan sabar banget, cocok buat yang belum pernah ngoding sama sekali. Lab mingguan lumayan menyita waktu tapi kerasa banget manfaatnya. Kerjain latihan soal sebelum kuis, jangan nunggu mepet.",
    helpful: 14, daysAgo: 60,
  },
  {
    course: "CSGE601020", lecturer: "Pak Bima", author: "Raka", semester: "Ganjil 2025/2026",
    overall: 4, difficulty: 4, workload: 5, teaching: 3, grading: 4,
    tags: ["CodingHeavy", "BanyakTugas", "UjianSusah"],
    body: "Tugas pemrogramannya banyak dan deadline-nya rapat. Materinya sendiri nggak susah kalau rajin latihan. Ujiannya lumayan nyusahin karena soalnya modifikasi dari latihan, jadi harus paham, bukan hafal.",
    helpful: 9, daysAgo: 52,
  },
  {
    course: "CSGE601020", lecturer: "Bu Ayu", author: null, semester: "Genap 2024/2025",
    overall: 5, difficulty: 3, workload: 3, teaching: 5, grading: 5,
    tags: ["DosenEnak", "SeruBanget"],
    body: "Ini matkul yang bikin aku jatuh cinta sama pemrograman. Banyak asisten yang ramah di lab, jadi gampang tanya kalau stuck.",
    helpful: 6, daysAgo: 200,
  },
  // Kalkulus 1
  {
    course: "CSGE601012", lecturer: "Pak Dimas", author: null, semester: "Ganjil 2025/2026",
    overall: 3, difficulty: 4, workload: 3, teaching: 3, grading: 3,
    tags: ["MathHeavy", "UjianSusah"],
    body: "Materinya padat dan kecepatan kelasnya tinggi. Kalau SMA-nya nggak kuat di turunan dan limit, siap-siap nambah belajar mandiri. Soal UTS dan UAS mirip contoh di slide, jadi kerjain semua latihannya.",
    helpful: 7, daysAgo: 58,
  },
  {
    course: "CSGE601012", lecturer: "Pak Dimas", author: "Nadia", semester: "Genap 2024/2025",
    overall: 4, difficulty: 4, workload: 2, teaching: 4, grading: 4,
    tags: ["MathHeavy", "MateriBerat"],
    body: "Tugasnya sedikit, tapi ujiannya yang menentukan. Pak Dimas suka kasih contoh dari dunia nyata sehingga lebih gampang kebayang.",
    helpful: 3, daysAgo: 190,
  },
  // Matematika Diskret 1
  {
    course: "CSGE601010", lecturer: "Bu Citra", author: null, semester: "Ganjil 2025/2026",
    overall: 4, difficulty: 4, workload: 3, teaching: 4, grading: 4,
    tags: ["MathHeavy", "MateriBerat"],
    body: "Bagian pembuktian bikin pusing di awal, tapi pelan-pelan terbiasa. Kuis mingguan bagus buat memaksa belajar rutin. Disarankan bikin kelompok belajar.",
    helpful: 11, daysAgo: 55,
  },
  {
    course: "CSGE601010", lecturer: "Bu Citra", author: "Dimas P.", semester: "Genap 2024/2025",
    overall: 5, difficulty: 3, workload: 3, teaching: 5, grading: 5,
    tags: ["DosenEnak", "MathHeavy"],
    body: "Bu Citra galak tapi adil, dan penilaiannya transparan. Kalau ikut semua kuis dan ngerjain PR, nilai aman.",
    helpful: 5, daysAgo: 210,
  },
  // Pengantar Sistem Digital
  {
    course: "CSCM601150", lecturer: "Pak Eko", author: null, semester: "Ganjil 2025/2026",
    overall: 3, difficulty: 3, workload: 4, teaching: 3, grading: 3,
    tags: ["BanyakTugas", "ProyekKelompok"],
    body: "Praktikumnya makan waktu karena harus ke lab, laporan juga banyak. Materinya nggak terlalu susah, tapi banyak yang harus dihafal dan dihitung manual.",
    helpful: 4, daysAgo: 62,
  },
  // MPK Bahasa Inggris
  {
    course: "UIGE600003", lecturer: null, author: null, semester: "Ganjil 2025/2026",
    overall: 4, difficulty: 1, workload: 2, teaching: 4, grading: 4,
    tags: ["SantaiAja", "AutoA"],
    body: "Santai, tugasnya essay dan presentasi. Asal masuk dan ikut aktif, hasilnya aman.",
    helpful: 8, daysAgo: 48,
  },
  // MPK Agama
  {
    course: "UIGE600004", lecturer: null, author: null, semester: "Genap 2024/2025",
    overall: 4, difficulty: 1, workload: 2, teaching: 4, grading: 4,
    tags: ["SantaiAja", "AbsenKetat"],
    body: "Diskusi kelompoknya seru, nggak terlalu berat. Presensi dicek tiap pertemuan, jangan bolos.",
    helpful: 2, daysAgo: 180,
  },
  // Dasar-Dasar Pemrograman 2
  {
    course: "CSGE602021", lecturer: "Bu Ayu", author: null, semester: "Genap 2025/2026",
    overall: 4, difficulty: 4, workload: 5, teaching: 4, grading: 4,
    tags: ["CodingHeavy", "BanyakTugas", "ProyekKelompok"],
    body: "Lebih berat dari DDP1 karena ada tugas pemrograman yang panjang dan proyek akhir kelompok. OOP-nya jadi pondasi penting buat matkul selanjutnya, jadi jangan setengah-setengah.",
    helpful: 10, daysAgo: 20,
  },
  {
    course: "CSGE602021", lecturer: "Bu Ayu", author: "Salsa", semester: "Genap 2024/2025",
    overall: 5, difficulty: 4, workload: 4, teaching: 5, grading: 4,
    tags: ["CodingHeavy", "DosenEnak"],
    body: "Capek tapi puas. Proyek akhirnya bikin portofolio pertama yang layak ditunjukin.",
    helpful: 6, daysAgo: 215,
  },
  // Statistika dan Probabilitas
  {
    course: "CSGE603015", lecturer: "Bu Fitri", author: null, semester: "Ganjil 2025/2026",
    overall: 3, difficulty: 3, workload: 3, teaching: 3, grading: 3,
    tags: ["MathHeavy", "BanyakBaca"],
    body: "Konsepnya lumayan abstrak di awal. Kalau udah paham distribusi, bab selanjutnya lebih lancar. Bawa kalkulator ilmiah ke ujian.",
    helpful: 3, daysAgo: 70,
  },
  // Pemrograman Berbasis Platform
  {
    course: "CSGE603028", lecturer: "Pak Bima", author: "Fajar", semester: "Ganjil 2025/2026",
    overall: 5, difficulty: 3, workload: 5, teaching: 4, grading: 4,
    tags: ["CodingHeavy", "ProyekKelompok", "SeruBanget"],
    body: "Seru banget kalau dapet tim yang solid. Beban kerjanya besar karena membangun aplikasi sungguhan dari nol sampai deploy, tapi ilmunya langsung kepake buat magang.",
    helpful: 17, daysAgo: 45,
  },
  {
    course: "CSGE603028", lecturer: "Pak Bima", author: null, semester: "Genap 2024/2025",
    overall: 4, difficulty: 3, workload: 4, teaching: 4, grading: 3,
    tags: ["CodingHeavy", "ProyekKelompok"],
    body: "Nilai individu sangat dipengaruhi kerja tim. Atur pembagian tugas sejak awal dan rajin commit biar kontribusinya kelihatan.",
    helpful: 8, daysAgo: 205,
  },
  // Teori Bahasa & Automata
  {
    course: "CSGE603011", lecturer: "Bu Citra", author: null, semester: "Genap 2025/2026",
    overall: 4, difficulty: 5, workload: 3, teaching: 4, grading: 4,
    tags: ["MateriBerat", "MathHeavy", "UjianSusah"],
    body: "Sulit secara konsep terutama bagian pumping lemma dan mesin Turing. Tugasnya sedikit, tapi latihan soal wajib banyak-banyak.",
    helpful: 9, daysAgo: 25,
  },
  // Sistem Basis Data
  {
    course: "CSGE604031", lecturer: "Bu Hana", author: null, semester: "Ganjil 2025/2026",
    overall: 5, difficulty: 3, workload: 4, teaching: 5, grading: 5,
    tags: ["DosenEnak", "ProyekKelompok"],
    body: "Materi SQL-nya aplikatif dan Bu Hana jelasin dengan studi kasus. Proyek akhir butuh kerja sama, tapi nilai adil.",
    helpful: 12, daysAgo: 40,
  },
  // Jaringan Komputer
  {
    course: "CSGE605041", lecturer: "Pak Gani", author: null, semester: "Ganjil 2025/2026",
    overall: 3, difficulty: 4, workload: 4, teaching: 3, grading: 3,
    tags: ["MateriBerat", "BanyakBaca"],
    body: "Banyak istilah dan protokol yang harus dihafal. Praktikum socket programming-nya menantang kalau belum nyaman dengan pemrograman.",
    helpful: 4, daysAgo: 65,
  },
  // Kriptografi
  {
    course: "CSCM606071", lecturer: "Pak Gani", author: "Ilham", semester: "Genap 2024/2025",
    overall: 4, difficulty: 4, workload: 2, teaching: 4, grading: 4,
    tags: ["MathHeavy", "MateriBerat"],
    body: "Matematikanya cukup berat di bagian RSA dan kurva eliptik, tapi tugas sedikit. Cocok buat yang suka teori dan keamanan.",
    helpful: 5, daysAgo: 190,
  },
  // Pembelajaran Mesin
  {
    course: "CSAI605061", lecturer: "Bu Hana", author: null, semester: "Ganjil 2025/2026",
    overall: 5, difficulty: 4, workload: 4, teaching: 5, grading: 4,
    tags: ["CodingHeavy", "MathHeavy", "DosenEnak"],
    body: "Seimbang antara teori dan praktik. Tugas notebook tiap minggu bikin paham, bukan sekadar hafal rumus. Kuasai aljabar linear dan statistik dulu biar lebih tenang.",
    helpful: 15, daysAgo: 38,
  },
  {
    course: "CSAI605061", lecturer: "Pak Indra", author: null, semester: "Genap 2024/2025",
    overall: 4, difficulty: 5, workload: 4, teaching: 3, grading: 3,
    tags: ["MateriBerat", "MathHeavy"],
    body: "Cepat dan dalam. Slide-nya padat, jadi perlu baca buku rujukan sendiri. Hasilnya worth it.",
    helpful: 4, daysAgo: 195,
  },
  // Analisis Proses Bisnis
  {
    course: "CSIS604051", lecturer: "Bu Julia", author: null, semester: "Ganjil 2025/2026",
    overall: 4, difficulty: 2, workload: 3, teaching: 4, grading: 4,
    tags: ["ProyekKelompok", "SantaiAja"],
    body: "Lebih ke studi kasus dan presentasi. Materi BPMN mudah dipelajari, tapi butuh kerja tim buat wawancara stakeholder.",
    helpful: 3, daysAgo: 50,
  },
];

async function main() {
  // Aman dijalankan berkali-kali: kosongkan dulu, lalu isi ulang.
  await prisma.review.deleteMany();
  await prisma.courseProgram.deleteMany();
  await prisma.course.deleteMany();
  await prisma.lecturer.deleteMany();

  const lecturerNames = Array.from(new Set(courses.flatMap((c) => c.lecturers)));
  const lecturerIds = new Map<string, number>();
  for (const name of lecturerNames) {
    const l = await prisma.lecturer.create({ data: { name } });
    lecturerIds.set(name, l.id);
  }

  const courseIds = new Map<string, number>();
  for (const c of courses) {
    const created = await prisma.course.create({
      data: {
        code: c.code,
        name: c.name,
        sks: c.sks,
        description: c.description,
        topics: c.topics.join(";"),
        verified: true,
        programs: {
          create: c.programs.map(([prodi, type, semester]) => ({ prodi, type, semester })),
        },
        lecturers: { connect: c.lecturers.map((n) => ({ id: lecturerIds.get(n)! })) },
      },
    });
    courseIds.set(c.code, created.id);
  }

  for (const c of courses) {
    if (c.prerequisites.length === 0) continue;
    await prisma.course.update({
      where: { id: courseIds.get(c.code)! },
      data: { prerequisites: { connect: c.prerequisites.map((code) => ({ id: courseIds.get(code)! })) } },
    });
  }

  const now = Date.now();
  for (const r of reviews) {
    await prisma.review.create({
      data: {
        courseId: courseIds.get(r.course)!,
        lecturerId: r.lecturer ? lecturerIds.get(r.lecturer)! : null,
        authorName: r.author,
        overall: r.overall,
        difficulty: r.difficulty,
        workload: r.workload,
        teaching: r.teaching,
        grading: r.grading,
        semesterTaken: r.semester,
        tags: r.tags.join(","),
        body: r.body,
        helpful: r.helpful,
        createdAt: new Date(now - r.daysAgo * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log(
    `Seed selesai: ${courses.length} matkul, ${lecturerNames.length} dosen, ${reviews.length} review.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
