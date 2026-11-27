/**
 * Importasi tambahan kurikulum Sarjana Kecerdasan Artifisial UI 2026.
 * Aman dijalankan berulang kali: hanya CREATE untuk kode yang belum ada.
 * Tidak menghapus/mengubah mata kuliah, ulasan, dosen, atau data yang sudah ada.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type CurriculumCourse = {
  code: string;
  name: string;
  sks: number;
  semester: number | null;
  type: "WAJIB" | "PILIHAN";
  description: string;
  topics?: string[];
  prerequisites?: string[];
};

const courses: CurriculumCourse[] = [
  // Mata kuliah wajib universitas/fakultas/program studi sesuai rekomendasi semester.
  { code: "UIGE600004", name: "MPK Agama", sks: 2, semester: 1, type: "WAJIB", description: "Mata kuliah wajib universitas yang membahas nilai, keyakinan, dan etika beragama sebagai landasan kehidupan pribadi dan bermasyarakat." },
  { code: "UIGE600003", name: "MPK Bahasa Inggris", sks: 2, semester: 1, type: "WAJIB", description: "Penguatan kemampuan berbahasa Inggris untuk memahami materi dan berkomunikasi dalam konteks akademik." },
  { code: "CSGE601020", name: "Dasar-Dasar Pemrograman 1", sks: 4, semester: 1, type: "WAJIB", description: "Pengantar konsep pemrograman dan pemecahan masalah komputasional, meliputi variabel, kontrol alur, fungsi, struktur data dasar, rekursi, dan pengenalan pemrograman berorientasi objek.", topics: ["Konsep pemrograman", "Variabel dan tipe data", "Percabangan dan perulangan", "Fungsi", "Rekursi", "Struktur data dasar", "Pengenalan OOP"] },
  { code: "CSAM601011", name: "Kalkulus Univariat", sks: 4, semester: 1, type: "WAJIB", description: "Fondasi kalkulus satu peubah yang mencakup limit, kekontinuan, turunan, integral, dan penerapannya sebagai dasar matematis komputasi dan kecerdasan artifisial.", topics: ["Limit dan kekontinuan", "Turunan", "Aplikasi turunan", "Integral", "Aplikasi integral"] },
  { code: "CSAM601010", name: "Logika dan Struktur Diskret", sks: 4, semester: 1, type: "WAJIB", description: "Pembahasan logika proposisi dan predikat, metode pembuktian, himpunan, fungsi, barisan, relasi, dan graf sebagai fondasi penalaran formal ilmu komputer.", topics: ["Logika proposisi", "Logika predikat", "Teknik pembuktian", "Himpunan dan fungsi", "Induksi matematika", "Graf"] },
  { code: "CSAM601012", name: "Struktur Linear", sks: 4, semester: 1, type: "WAJIB", description: "Pengenalan konsep aljabar linear seperti vektor, matriks, sistem persamaan linear, transformasi linear, nilai eigen, dan ruang vektor untuk mendukung pemodelan AI.", topics: ["Vektor dan matriks", "Sistem persamaan linear", "Ruang vektor", "Transformasi linear", "Nilai dan vektor eigen"] },
  { code: "UIGE600007", name: "MPK Terintegrasi", sks: 6, semester: 2, type: "WAJIB", description: "Mata kuliah pengembangan karakter terintegrasi yang membangun kemampuan berpikir kritis, komunikasi, kolaborasi, dan kepedulian terhadap persoalan sosial." },
  { code: "CSGE601021", name: "Dasar-Dasar Pemrograman 2", sks: 4, semester: 2, type: "WAJIB", description: "Lanjutan Dasar-Dasar Pemrograman 1 yang berfokus pada paradigma pemrograman berorientasi objek, perancangan kelas, pewarisan, polimorfisme, penanganan kesalahan, dan GUI.", topics: ["Pemrograman berorientasi objek", "Kelas dan objek", "Array dan ArrayList", "Generics", "Inheritance dan polymorphism", "Exception handling", "GUI"], prerequisites: ["CSGE601020"] },
  { code: "CSGE602040", name: "Struktur Data dan Algoritma", sks: 4, semester: 2, type: "WAJIB", description: "Pembahasan representasi data dan algoritma untuk menyelesaikan masalah komputasi secara efisien, termasuk analisis kompleksitas dan struktur data fundamental.", topics: ["Analisis algoritma", "Kompleksitas waktu dan ruang", "Struktur data", "Sorting dan searching", "Graf dan traversal"], prerequisites: ["CSGE601020"] },
  { code: "CSAM601022", name: "Desain Produk Kecerdasan Artifisial", sks: 3, semester: 2, type: "WAJIB", description: "Pengantar perancangan produk berbasis AI dari identifikasi kebutuhan pengguna, riset dan desain UX, prototipe, integrasi komponen AI, hingga evaluasi produk.", topics: ["Pengantar AI", "AI dalam produk", "Riset pengguna", "Desain UI/UX", "Prototyping", "Etika AI", "Validasi dan evaluasi produk"], prerequisites: ["CSGE601020"] },
  { code: "CSAM601014", name: "Probabilitas dan Statistika", sks: 3, semester: 2, type: "WAJIB", description: "Dasar probabilitas dan statistika untuk analisis data dan pemodelan AI, meliputi peubah acak, distribusi peluang, estimasi, pengujian hipotesis, dan pemodelan statistik.", topics: ["Probabilitas", "Peubah acak", "Distribusi peluang", "Ekspektasi dan varians", "Estimasi", "Uji hipotesis"], prerequisites: ["CSAM601010", "CSAM601011"] },
  { code: "CSGE602070", name: "Basis Data", sks: 4, semester: 3, type: "WAJIB", description: "Konsep dan praktik manajemen basis data yang mencakup pemodelan ER/EER, model relasional, SQL, indeks, normalisasi, pemrosesan kueri, dan perancangan basis data.", topics: ["Konsep DBMS", "Pemodelan ER/EER", "Model relasional", "SQL", "Indexing", "Normalisasi", "Pemrosesan kueri"], prerequisites: ["CSGE601021"] },
  { code: "CSAM602013", name: "Kalkulus Multivariat", sks: 3, semester: 3, type: "WAJIB", description: "Kalkulus peubah banyak untuk AI dan machine learning, meliputi gradien, Jacobian, Hessian, optimisasi analitis, integral multivariat, dan automatic differentiation.", topics: ["Fungsi multivariat", "Gradien", "Jacobian dan chain rule", "Kalkulus matriks", "Hessian", "Optimisasi", "Automatic differentiation"], prerequisites: ["CSAM601011", "CSAM601012"] },
  { code: "CSAM602150", name: "Pengantar Arsitektur Komputer dan Sistem Operasi", sks: 4, semester: 3, type: "WAJIB", description: "Pengenalan organisasi dan arsitektur komputer serta sistem operasi, termasuk representasi data, prosesor, memori, proses, konkurensi, dan pengelolaan sumber daya sistem.", topics: ["Organisasi komputer", "Representasi data", "Prosesor dan memori", "Sistem operasi", "Proses dan thread", "Manajemen sumber daya"], prerequisites: ["CSGE601020"] },
  { code: "CSAM602131", name: "Representasi Pengetahuan dan Penalaran", sks: 3, semester: 3, type: "WAJIB", description: "Kajian cara merepresentasikan pengetahuan secara formal dan melakukan penalaran otomatis untuk membangun sistem cerdas berbasis pengetahuan.", topics: ["Representasi pengetahuan", "Logika", "Sistem berbasis aturan", "Penalaran otomatis", "Ontologi"], prerequisites: ["CSAM601010"] },
  { code: "CSAM602130", name: "Sains Data dan Pemelajaran Mesin", sks: 4, semester: 3, type: "WAJIB", description: "Pengantar proses sains data dan machine learning, mulai dari pengumpulan serta pengolahan data hingga pemodelan, pelatihan, dan evaluasi model pembelajaran mesin.", topics: ["Siklus sains data", "Eksplorasi dan prapemrosesan data", "Regresi", "Klasifikasi", "Clustering", "Evaluasi model"], prerequisites: ["CSGE601020", "CSAM601014", "CSAM601012"] },
  { code: "CSAM602232", name: "Pemelajaran Dalam", sks: 4, semester: 4, type: "WAJIB", description: "Pembahasan jaringan saraf tiruan dan deep learning, termasuk proses pelatihan, backpropagation, arsitektur jaringan, regularisasi, dan penerapannya pada data kompleks.", topics: ["Neural networks", "Backpropagation", "Optimisasi jaringan", "CNN", "RNN", "Regularisasi"], prerequisites: ["CSAM602130", "CSGE602040"] },
  { code: "CSAM602241", name: "Pencarian dan Optimisasi", sks: 4, semester: 4, type: "WAJIB", description: "Kajian algoritma pencarian dan optimisasi untuk menemukan solusi terbaik atau mendekati terbaik pada ruang solusi yang kompleks.", topics: ["Uninformed search", "Informed search", "Heuristik", "Optimisasi", "Local search", "Metaheuristik"], prerequisites: ["CSAM602013", "CSGE602040"] },
  { code: "CSAM602233", name: "Penglihatan Komputer", sks: 4, semester: 4, type: "WAJIB", description: "Teknik agar komputer dapat memperoleh, mengolah, dan memahami informasi visual dari citra atau video, termasuk representasi citra dan pengenalan pola visual.", topics: ["Pengolahan citra", "Fitur visual", "Klasifikasi citra", "Deteksi objek", "Segmentasi", "Evaluasi model visual"], prerequisites: ["CSAM602130", "CSGE602040"] },
  { code: "CSAM602251", name: "Rekayasa dan Operasi Sistem Kecerdasan Artifisial", sks: 4, semester: 4, type: "WAJIB", description: "Prinsip rekayasa untuk membangun, mengintegrasikan, menguji, menerapkan, dan mengoperasikan sistem AI secara andal dalam lingkungan nyata.", topics: ["Arsitektur sistem AI", "Integrasi model", "Deployment", "Pengujian", "Monitoring", "MLOps"], prerequisites: ["CSAM601022", "CSAM602150", "CSAM602130"] },
  { code: "CSAM602271", name: "Rekayasa Data", sks: 4, semester: 4, type: "WAJIB", description: "Perancangan dan pembangunan infrastruktur serta alur data untuk mengumpulkan, menyimpan, mentransformasikan, dan menyediakan data bagi analitik dan sistem AI.", topics: ["Pipeline data", "ETL/ELT", "Integrasi data", "Penyimpanan data", "Pemrosesan data", "Kualitas data"], prerequisites: ["CSGE602070", "CSAM602130"] },
  { code: "CSGE603091", name: "Metodologi Penelitian dan Penulisan Ilmiah", sks: 3, semester: 5, type: "WAJIB", description: "Pengenalan metode penelitian, perumusan masalah, tinjauan pustaka, desain eksperimen, analisis hasil, etika penelitian, dan penulisan karya ilmiah." },
  { code: "CSAM603090", name: "Etika Kecerdasan Artifisial", sks: 3, semester: 5, type: "WAJIB", description: "Kajian prinsip etika dan tanggung jawab dalam pengembangan serta penggunaan AI, termasuk keadilan, bias, transparansi, privasi, akuntabilitas, dan dampak sosial.", topics: ["Prinsip etika AI", "Bias dan fairness", "Explainability", "Privasi", "Transparansi", "Akuntabilitas"], prerequisites: ["CSAM602251"] },
  { code: "CSAM603152", name: "Jaringan Sistem Komputer", sks: 4, semester: 5, type: "WAJIB", description: "Mempelajari jaringan komputer dan internet, protokol berlapis OSI/TCP-IP, socket programming, layanan jaringan, routing, transport, dan keamanan jaringan.", topics: ["Arsitektur jaringan", "Application layer", "Socket programming", "TCP dan UDP", "Network layer", "Link layer", "Keamanan jaringan"], prerequisites: ["CSAM602150"] },
  { code: "CSAM603135", name: "Kecerdasan Artifisial Generatif", sks: 4, semester: 5, type: "WAJIB", description: "Pembahasan model generatif yang mampu menghasilkan konten, mencakup fondasi model generatif modern, large language models, teknik prompting, dan penerapan serta evaluasinya.", topics: ["Model generatif", "Large language models", "Transformer", "Prompting", "Fine-tuning", "Evaluasi AI generatif"], prerequisites: ["CSAM602232", "CSAM602251"] },
  { code: "CSAM603134", name: "Pengolahan Bahasa Manusia", sks: 4, semester: 5, type: "WAJIB", description: "Teknik komputasional untuk memproses dan memahami bahasa manusia, mulai dari prapemrosesan teks hingga pemodelan bahasa dan penerapan machine learning pada teks.", topics: ["Prapemrosesan teks", "Representasi kata", "Pemodelan bahasa", "Klasifikasi teks", "Sequence models", "Evaluasi NLP"], prerequisites: ["CSAM602130", "CSGE602040"] },
  { code: "CSAM603223", name: "Proyek Pengembangan Produk Kecerdasan Artifisial", sks: 6, semester: 6, type: "WAJIB", description: "Proyek tim untuk merancang, mengembangkan, mengintegrasikan, dan mengevaluasi produk berbasis AI dengan mempertimbangkan kebutuhan pengguna, aspek teknis, dan etika.", topics: ["Perencanaan proyek", "Pengembangan produk AI", "Integrasi sistem", "Pengujian dan evaluasi", "Presentasi produk"], prerequisites: ["CSAM603152", "CSAM602251", "CSAM603090", "CSAM603135", "CSAM602271"] },
  { code: "CSGE604097", name: "Kerja Praktik", sks: 6, semester: 7, type: "WAJIB", description: "Kegiatan praktik profesional di lingkungan kerja untuk menerapkan pengetahuan dan keterampilan komputasi serta kecerdasan artifisial. Prasyarat tambahan kurikulum: telah memperoleh minimal 97 SKS." },
  { code: "CSGE614093", name: "Komputer dan Masyarakat", sks: 3, semester: 7, type: "WAJIB", description: "Analisis dampak sosial, ekonomi, hukum, dan etika dari teknologi komputer serta tanggung jawab profesional pengembang teknologi. Mata kuliah diambil pada semester 7 atau setelahnya." },
  { code: "CSGE604099", name: "Tugas Akhir Individu", sks: 6, semester: 8, type: "WAJIB", description: "Pelaksanaan penelitian dan penulisan tugas akhir secara individu untuk merumuskan, mengembangkan, dan mengevaluasi solusi atau kajian ilmiah. Prasyarat tambahan: minimal semester 7 dan lulus Metodologi Penelitian dan Penulisan Ilmiah.", prerequisites: ["CSGE603091"] },
  { code: "CSGE604098", name: "Tugas Akhir Proyek Kelompok", sks: 4, semester: 8, type: "WAJIB", description: "Pelaksanaan tugas akhir berbasis proyek secara berkelompok untuk merancang dan membangun solusi komputasi serta mendokumentasikan hasilnya. Prasyarat tambahan: minimal semester 7 dan lulus Metodologi Penelitian dan Penulisan Ilmiah.", prerequisites: ["CSGE603091"] },

  // Mata kuliah pilihan Prodiska dari Tabel 6.3 kurikulum 2026.
  { code: "CSAE604236", name: "Analitika Data Sosial", sks: 3, semester: null, type: "PILIHAN", description: "Penerapan metode sains data dan analisis komputasional untuk memahami pola, tren, dan fenomena sosial dari data.", prerequisites: ["CSAM603134"] },
  { code: "CSAE604070", name: "Basis Data Kecerdasan Artifisial", sks: 3, semester: null, type: "PILIHAN", description: "Pendekatan dan teknologi basis data untuk mendukung penyimpanan, pengelolaan, serta pemrosesan data dalam aplikasi kecerdasan artifisial.", prerequisites: ["CSGE602070", "CSAM602271"] },
  { code: "CSAE604240", name: "Bioinformatika", sks: 3, semester: null, type: "PILIHAN", description: "Pemanfaatan komputasi, analisis data, dan machine learning untuk mengolah serta memahami data biologis dan biomedis.", prerequisites: ["CSAM602130", "CSGE602040", "CSAM602232"] },
  { code: "CSAE604131", name: "Graf Pengetahuan", sks: 3, semester: null, type: "PILIHAN", description: "Representasi entitas dan relasi dalam bentuk knowledge graph serta pemanfaatannya untuk integrasi data dan penalaran berbasis pengetahuan.", prerequisites: ["CSGE602070", "CSAM602131"] },
  { code: "CSAE604034", name: "Kecerdasan Artifisial Tepi", sks: 3, semester: null, type: "PILIHAN", description: "Penerapan model dan sistem AI pada perangkat tepi dengan memperhatikan keterbatasan komputasi, latensi, energi, dan konektivitas.", prerequisites: ["CSAM603152", "CSAM602251"] },
  { code: "CSAE604030", name: "Pemelajaran Mesin Klasik", sks: 3, semester: null, type: "PILIHAN", description: "Pendalaman algoritma machine learning klasik untuk pemodelan prediktif, pembelajaran terawasi dan tak terawasi, serta evaluasi model.", prerequisites: ["CSAM602241", "CSAM602130"] },
  { code: "CSAE604233", name: "Pemelajaran Penguatan", sks: 3, semester: null, type: "PILIHAN", description: "Kajian reinforcement learning yang mempelajari bagaimana agen mengambil keputusan melalui interaksi dengan lingkungan dan umpan balik reward.", prerequisites: ["CSAM602130", "CSAM602241", "CSAM602232"] },
  { code: "CSAE604222", name: "Pemrograman Logika", sks: 4, semester: null, type: "PILIHAN", description: "Paradigma pemrograman deklaratif berbasis logika untuk merepresentasikan fakta, aturan, relasi, dan proses pencarian solusi.", prerequisites: ["CSGE601020", "CSAM602131"] },
  { code: "CSAE604032", name: "Pemrosesan Bahasa Lisan", sks: 3, semester: null, type: "PILIHAN", description: "Teknik komputasional untuk mengolah sinyal dan bahasa lisan, termasuk pengenalan ujaran serta pemodelan informasi audio.", prerequisites: ["CSAM602232", "CSAM603134"] },
  { code: "CSAE604037", name: "Penambangan Data", sks: 3, semester: null, type: "PILIHAN", description: "Metode untuk menemukan pola, hubungan, dan pengetahuan yang berguna dari kumpulan data berukuran besar.", prerequisites: ["CSGE602070", "CSAM602130"] },
  { code: "CSAE604033", name: "Peramalan Kuantitatif", sks: 3, semester: null, type: "PILIHAN", description: "Metode statistik dan machine learning untuk menganalisis data historis dan menghasilkan prediksi nilai atau kejadian pada masa mendatang.", prerequisites: ["CSAM602130"] },
  { code: "CSAE604232", name: "Robotika", sks: 3, semester: null, type: "PILIHAN", description: "Penerapan kecerdasan artifisial pada sistem robot, termasuk persepsi, perencanaan gerak, pengambilan keputusan, dan interaksi dengan lingkungan.", prerequisites: ["CSAM602130", "CSAM602150"] },
  { code: "CSAE604031", name: "Pemelajaran Mesin Graf", sks: 3, semester: null, type: "PILIHAN", description: "Pengembangan model machine learning untuk data berbentuk graf yang merepresentasikan objek dan hubungan antarobjek.", prerequisites: ["CSAM602232", "CSAM602241"] },
  { code: "CSAE604135", name: "Temu-Balik Informasi", sks: 4, semester: null, type: "PILIHAN", description: "Teknik pencarian, pemeringkatan, dan pengambilan informasi relevan dari koleksi dokumen atau data berskala besar.", prerequisites: ["CSAM602232"] },
  { code: "CSAE604035", name: "Visualisasi Data dan Informasi", sks: 3, semester: null, type: "PILIHAN", description: "Prinsip dan teknik menyajikan data serta informasi secara visual agar pola, hubungan, dan temuan dapat dipahami dengan efektif.", prerequisites: ["CSAM601022", "CSAM602130"] },
];

async function main() {
  const existing = await prisma.course.findMany({ select: { code: true } });
  const existingCodes = new Set(existing.map((course) => course.code));
  const toInsert = courses.filter((course) => !existingCodes.has(course.code));
  const insertedCodes = new Set(toInsert.map((course) => course.code));

  // Buat seluruh course dahulu agar relasi prasyarat dapat dihubungkan setelahnya.
  for (const course of toInsert) {
    await prisma.course.create({
      data: {
        code: course.code,
        name: course.name,
        sks: course.sks,
        description: course.description,
        topics: (course.topics ?? []).join(";"),
        verified: true,
        programs: {
          create: [{ prodi: "KA", type: course.type, semester: course.semester }],
        },
      },
    });
  }

  // Hubungkan prasyarat hanya pada mata kuliah yang baru ditambahkan.
  for (const course of toInsert) {
    if (!course.prerequisites?.length) continue;
    const validPrerequisites = course.prerequisites.filter((code) => existingCodes.has(code) || insertedCodes.has(code));
    if (!validPrerequisites.length) continue;
    await prisma.course.update({
      where: { code: course.code },
      data: { prerequisites: { connect: validPrerequisites.map((code) => ({ code })) } },
    });
  }

  console.log(`Import kurikulum selesai. Ditambahkan: ${toInsert.length}; dilewati karena kode sudah ada: ${courses.length - toInsert.length}.`);
  console.log("Data mata kuliah, ulasan, dan dosen yang sudah ada tidak dihapus atau diperbarui.");
}

main()
  .catch((error) => {
    console.error("Import kurikulum gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
