import Link from "next/link";
import { Star } from "lucide-react";
import { programLabel } from "@/lib/constants";
import type { CourseListItem } from "@/lib/queries";
import { STAR_FILLED } from "@/lib/ui";
import { WorkloadBadge } from "./WorkloadBadge";

const MAX_PROGRAMS = 3;

export function CourseCard({ course }: { course: CourseListItem }) {
  const { summary } = course;
  const shown = course.programs.slice(0, MAX_PROGRAMS);
  const hidden = course.programs.length - shown.length;

  return (
    <Link
      href={`/courses/${course.id}`}
      className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-ink/40"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium tabular-nums text-muted">{course.code}</span>
        <span className="shrink-0 rounded-md bg-sunken px-2 py-0.5 text-xs font-semibold">{course.sks} SKS</span>
      </div>

      <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug tracking-tight">{course.name}</h3>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {shown.map((p) => (
          <span key={p.prodi} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">
            <span className="font-semibold text-ink">{p.prodi}</span> {programLabel(p)}
          </span>
        ))}
        {hidden > 0 && <span className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">+{hidden}</span>}
        {!course.verified && (
          <span className="rounded-md bg-midbg px-2 py-0.5 text-xs font-medium text-mid">Belum diverifikasi</span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        {summary.overall !== null ? (
          <div className="flex items-center gap-1.5">
            <Star className={`h-5 w-5 ${STAR_FILLED}`} aria-hidden />
            <span className="font-display text-xl font-bold tabular-nums">{summary.overall.toFixed(1)}</span>
            <span className="text-xs text-muted">dari {summary.count} review</span>
          </div>
        ) : (
          <span className="text-sm text-muted">Belum ada review</span>
        )}
        <WorkloadBadge load={summary.load} />
      </div>
    </Link>
  );
}
