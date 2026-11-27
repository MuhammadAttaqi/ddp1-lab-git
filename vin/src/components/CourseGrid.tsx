import { SearchX } from "lucide-react";
import type { Filters } from "@/lib/filters";
import { hasActiveFilters } from "@/lib/filters";
import { listCourses } from "@/lib/queries";
import { AddCourseButton } from "./AddCourseButton";
import { ClearFiltersButton } from "./ClearFiltersButton";
import { CourseCard } from "./CourseCard";

export async function CourseGrid({ filters }: { filters: Filters }) {
  const courses = await listCourses(filters);

  if (courses.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-dashed border-line px-6 py-12 text-center">
        <SearchX className="mx-auto h-10 w-10 text-muted" aria-hidden />
        <h2 className="mt-4 font-display text-xl font-bold">Tidak ada matkul yang cocok</h2>
        <p className="mt-2 text-sm text-muted">
          Coba kata kunci lain atau longgarkan filter. Kalau matkulnya memang belum terdaftar, kamu bisa menambahkannya sendiri.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {hasActiveFilters(filters) && <ClearFiltersButton />}
          <AddCourseButton prefillName={filters.q} label="Tambah matkul ini" />
        </div>
      </div>
    );
  }

  return (
    <section aria-live="polite">
      <p className="mb-4 text-sm text-muted">{courses.length} matkul ditemukan</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <li key={c.id}>
            <CourseCard course={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CourseGridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat daftar matkul">
      <div className="mb-4 h-5 w-36 animate-pulse rounded bg-sunken" />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex h-44 animate-pulse flex-col rounded-2xl border border-line bg-surface p-5">
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-sunken" />
              <div className="h-5 w-12 rounded bg-sunken" />
            </div>
            <div className="mt-4 h-5 w-3/4 rounded bg-sunken" />
            <div className="mt-3 flex gap-2">
              <div className="h-5 w-16 rounded bg-sunken" />
              <div className="h-5 w-16 rounded bg-sunken" />
            </div>
            <div className="mt-auto flex justify-between">
              <div className="h-6 w-28 rounded bg-sunken" />
              <div className="h-6 w-20 rounded-full bg-sunken" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
