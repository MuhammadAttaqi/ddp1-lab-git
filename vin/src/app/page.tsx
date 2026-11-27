import { Suspense } from "react";
import { CourseGrid, CourseGridSkeleton } from "@/components/CourseGrid";
import { FilterBar } from "@/components/FilterBar";
import { parseFilters } from "@/lib/filters";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <h1 className="max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Baca pengalaman kakak tingkat sebelum mengambil matkul
          </h1>
          <p className="mt-3 max-w-xl text-muted">
            Lihat seberapa berat tugasnya, seberapa sulit ujiannya, dan bagaimana dosennya mengajar, langsung dari
            mahasiswa yang sudah menjalaninya.
          </p>
          <div className="mt-6">
            <FilterBar current={filters} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <Suspense key={JSON.stringify(filters)} fallback={<CourseGridSkeleton />}>
          <CourseGrid filters={filters} />
        </Suspense>
      </div>
    </>
  );
}
