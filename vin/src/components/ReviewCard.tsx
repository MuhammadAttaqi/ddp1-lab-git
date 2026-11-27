import { UserRound } from "lucide-react";
import { formatDate, splitList } from "@/lib/format";
import { HelpfulButton } from "./HelpfulButton";
import { StarRating } from "./StarRating";

export type ReviewData = {
  id: number;
  authorName: string | null;
  overall: number;
  difficulty: number;
  workload: number;
  teaching: number | null;
  grading: number | null;
  semesterTaken: string;
  tags: string;
  body: string;
  helpful: number;
  createdAt: Date;
  lecturer: { name: string } | null;
};

export function ReviewCard({ review: r }: { review: ReviewData }) {
  const tags = splitList(r.tags, ",");
  const scores = [
    { label: "Kesulitan", value: r.difficulty },
    { label: "Beban", value: r.workload },
    { label: "Mengajar", value: r.teaching },
    { label: "Nilai", value: r.grading },
  ].filter((s): s is { label: string; value: number } => s.value !== null);

  return (
    <article className="rounded-2xl border border-line bg-surface p-5">
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sunken text-sm font-bold text-muted">
            {r.authorName ? r.authorName.charAt(0).toUpperCase() : <UserRound className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{r.authorName ?? "Anonim"}</p>
            <p className="text-xs text-muted">Mengambil {r.semesterTaken}</p>
            {r.lecturer && <p className="text-xs text-muted">Dosen: {r.lecturer.name}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StarRating value={r.overall} size={15} />
          <span className="text-xs text-muted">Keseluruhan {r.overall}/5</span>
        </div>
      </header>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {scores.map((s) => (
          <li key={s.label} className="text-muted">
            {s.label} <span className="font-semibold tabular-nums text-ink">{s.value}/5</span>
          </li>
        ))}
      </ul>

      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <li key={t} className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium">
              #{t}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 max-w-prose whitespace-pre-line leading-relaxed">{r.body}</p>

      <footer className="mt-4 flex items-center justify-between gap-3">
        <time dateTime={r.createdAt.toISOString()} className="text-xs text-muted">
          {formatDate(r.createdAt)}
        </time>
        <HelpfulButton reviewId={r.id} initial={r.helpful} />
      </footer>
    </article>
  );
}
