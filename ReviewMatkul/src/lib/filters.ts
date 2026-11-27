import {
  COURSE_TYPE_VALUES,
  PRODI_VALUES,
  SEMESTERS,
  SORTS,
  type CourseType,
  type ProdiValue,
  type SortValue,
} from "./constants";

export type Filters = {
  q?: string;
  prodi?: ProdiValue;
  type?: CourseType;
  semester?: number;
  sort: SortValue;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Mengubah query string menjadi filter yang sudah divalidasi. Nilai asing diabaikan. */
export function parseFilters(sp: RawParams): Filters {
  const q = first(sp.q)?.trim().slice(0, 80) || undefined;
  const prodi = PRODI_VALUES.find((p) => p === first(sp.prodi));
  const type = COURSE_TYPE_VALUES.find((t) => t === first(sp.type));
  const semesterNum = Number(first(sp.semester));
  const semester = SEMESTERS.find((s) => s === semesterNum);
  const sort = SORTS.find((s) => s.value === first(sp.sort))?.value ?? "rating";
  return { q, prodi, type, semester, sort };
}

export function hasActiveFilters(f: Filters): boolean {
  return Boolean(f.q || f.prodi || f.type || f.semester || f.sort !== "rating");
}
