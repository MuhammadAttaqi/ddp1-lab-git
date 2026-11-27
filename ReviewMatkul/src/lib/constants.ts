export const PRODI = [
  { value: "IK", label: "Ilmu Komputer" },
  { value: "SI", label: "Sistem Informasi" },
  { value: "KA", label: "Kecerdasan Artifisial" },
  { value: "IK KKI", label: "Ilmu Komputer KKI" },
] as const;

export type ProdiValue = (typeof PRODI)[number]["value"];
export const PRODI_VALUES = PRODI.map((p) => p.value) as [ProdiValue, ...ProdiValue[]];

export const COURSE_TYPES = [
  { value: "WAJIB", label: "Wajib" },
  { value: "PILIHAN", label: "Pilihan" },
] as const;

export type CourseType = (typeof COURSE_TYPES)[number]["value"];
export const COURSE_TYPE_VALUES = COURSE_TYPES.map((t) => t.value) as [CourseType, ...CourseType[]];

export const SORTS = [
  { value: "rating", label: "Rating tertinggi" },
  { value: "reviews", label: "Paling banyak direview" },
  { value: "chill", label: "Paling santai" },
] as const;

export type SortValue = (typeof SORTS)[number]["value"];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const TAGS = [
  "BanyakTugas",
  "DosenEnak",
  "AutoA",
  "CodingHeavy",
  "BanyakBaca",
  "ProyekKelompok",
  "UjianSusah",
  "MateriBerat",
  "MathHeavy",
  "AbsenKetat",
  "SeruBanget",
  "SantaiAja",
] as const;

export type TagValue = (typeof TAGS)[number];
export const TAG_VALUES = TAGS as unknown as [TagValue, ...TagValue[]];

export function programLabel(p: { type: string; semester: number | null }): string {
  if (p.type === "WAJIB") return p.semester ? `Wajib, sem ${p.semester}` : "Wajib";
  return "Pilihan";
}

/** Daftar "Ganjil 2026/2027", "Genap 2025/2026", ... dari yang terbaru. */
export function semesterTakenOptions(now: Date = new Date()): string[] {
  const month = now.getMonth() + 1; // 1-12
  const startYear = month >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const out: string[] = [];
  // Januari-Juli: semester berjalan adalah Genap tahun ajaran yang sama.
  if (month < 8) out.push(`Genap ${startYear}/${startYear + 1}`);
  for (let y = startYear; y >= startYear - 6; y--) {
    out.push(`Ganjil ${y}/${y + 1}`);
    out.push(`Genap ${y - 1}/${y}`);
  }
  return out.slice(0, -1); // buang "Genap" paling lama yang tahun ajarannya tidak lengkap
}
