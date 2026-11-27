import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RatingBreakdown } from "@/components/RatingBreakdown";
import { ReviewButton } from "@/components/ReviewButton";
import { ReviewCard } from "@/components/ReviewCard";
import { StarRating } from "@/components/StarRating";
import { WorkloadBadge } from "@/components/WorkloadBadge";
import { cn } from "@/lib/cn";
import { programLabel } from "@/lib/constants";
import { splitList } from "@/lib/format";
import { getCourse, type ReviewOrder } from "@/lib/queries";
import { summarize } from "@/lib/stats";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ urut?: string }>;
};

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  if (id === null) return { title: "Matkul tidak ditemukan" };
  const course = await prisma.course.findUnique({ where: { id }, select: { name: true, code: true } });
  if (!course) return { title: "Matkul tidak ditemukan" };
  return {
    title: course.name,
    description: `Review ${course.name} (${course.code}) dari mahasiswa: kesulitan, beban tugas, dan gaya mengajar.`,
  };
}

export default async function CoursePage({ params, searchParams }: Props) {
  const id = parseId((await params).id);
  if (id === null) notFound();

  const order: ReviewOrder = (await searchParams).urut === "membantu" ? "membantu" : "terbaru";
  const course = await getCourse(id, order);
  if (!course) notFound();

  const summary = summarize(course.reviews);
  const topics = splitList(course.topics, ";");

  // Tag paling sering muncul di review.
  const tagCounts = new Map<string, number>();
  for (const r of course.reviews) {
    for (const t of splitList(r.tags, ",")) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6);

  const sortLink = (value: ReviewOrder, label: string) => (
    <Link
      href={value === "terbaru" ? `/courses/${course.id}` : `/courses/${course.id}?urut=${value}`}
      scroll={false}
      aria-current={order === value ? "true" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        order === value ? "border-brand bg-brand font-semibold text-brandink" : "border-line hover:bg-sunken",
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Semua matkul
      </Link>

      <header className="mt-5">
        <p className="text-sm font-medium tabular-nums text-muted">{course.code}</p>
        <h1 className="mt-1 max-w-3xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          {course.name}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-sunken px-2.5 py-1 text-sm font-semibold">{course.sks} SKS</span>
          {course.programs.map((p) => (
            <span key={p.id} className="rounded-md border border-line px-2.5 py-1 text-sm text-muted">
              <span className="font-semibold text-ink">{p.prodi}</span> {programLabel(p)}
            </span>
          ))}
          <WorkloadBadge load={summary.load} />
          {!course.verified && (
            <span className="rounded-md bg-midbg px-2.5 py-1 text-sm font-medium text-mid">Belum diverifikasi</span>
          )}
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <aside className="self-start rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="flex items-end gap-4">
            <p className="font-display text-5xl font-extrabold leading-none tabular-nums">
              {summary.overall !== null ? summary.overall.toFixed(1) : "-"}
            </p>
            <div className="pb-0.5">
              {summary.overall !== null && <StarRating value={summary.overall} size={18} />}
              <p className="mt-1 text-sm text-muted">
                {summary.count > 0 ? `dari ${summary.count} review` : "Belum ada review"}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <ReviewButton courseId={course.id} courseName={course.name} lecturers={course.lecturers.map((l) => l.name)} />
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <RatingBreakdown
              rows={[
                { label: "Tingkat kesulitan", hint: "Makin tinggi makin sulit", value: summary.difficulty, tone: "load" },
                { label: "Beban tugas", hint: "Makin tinggi makin berat", value: summary.workload, tone: "load" },
                { label: "Kejelasan mengajar", hint: "Makin tinggi makin jelas", value: summary.teaching, tone: "quality" },
                { label: "Keadilan nilai", hint: "Makin tinggi makin adil", value: summary.grading, tone: "quality" },
              ]}
            />
          </div>

          {topTags.length > 0 && (
            <div className="mt-5 border-t border-line pt-5">
              <h2 className="text-sm font-medium">Sering disebut</h2>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {topTags.map(([tag, n]) => (
                  <li key={tag} className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium">
                    #{tag} <span className="text-muted">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <section className="space-y-6 lg:col-start-1 lg:row-start-1" aria-labelledby="about-heading">
          <h2 id="about-heading" className="sr-only">
            Tentang matkul
          </h2>
          <p className="max-w-prose leading-relaxed">
            {course.description || "Belum ada deskripsi untuk matkul ini."}
          </p>

          {topics.length > 0 && (
            <div>
              <h3 className="text-sm font-medium">Topik utama</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {topics.map((t) => (
                  <li key={t} className="rounded-md border border-line px-2.5 py-1 text-sm">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium">Prasyarat</h3>
              {course.prerequisites.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {course.prerequisites.map((p) => (
                    <li key={p.id}>
                      <Link href={`/courses/${p.id}`} className="text-link underline-offset-2 hover:underline">
                        {p.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">Tidak ada prasyarat</p>
              )}
            </div>
            <div>
              <h3 className="text-sm font-medium">Membuka matkul</h3>
              {course.requiredFor.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {course.requiredFor.map((p) => (
                    <li key={p.id}>
                      <Link href={`/courses/${p.id}`} className="text-link underline-offset-2 hover:underline">
                        {p.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">Tidak ada</p>
              )}
            </div>
          </div>

          {course.lecturers.length > 0 && (
            <div>
              <h3 className="text-sm font-medium">Dosen yang pernah disebut di review</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {course.lecturers.map((l) => (
                  <li key={l.id} className="rounded-md bg-sunken px-2.5 py-1 text-sm">
                    {l.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="lg:col-start-1 lg:row-start-2" aria-labelledby="reviews-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="reviews-heading" className="font-display text-2xl font-bold tracking-tight">
              Review ({course.reviews.length})
            </h2>
            {course.reviews.length > 1 && (
              <nav aria-label="Urutkan review" className="flex gap-2">
                {sortLink("terbaru", "Terbaru")}
                {sortLink("membantu", "Paling membantu")}
              </nav>
            )}
          </div>

          {course.reviews.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
              <h3 className="font-display text-lg font-bold">Jadilah yang pertama menulis review</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                Pernah mengambil matkul ini? Ceritakan beban tugas dan tips lulusnya supaya adik tingkat terbantu.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {course.reviews.map((r) => (
                <li key={r.id}>
                  <ReviewCard review={r} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
