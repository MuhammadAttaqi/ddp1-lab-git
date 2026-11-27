import { cn } from "@/lib/cn";

type Row = {
  label: string;
  hint: string;
  value: number | null;
  /** "load": makin tinggi makin berat (merah). "quality": makin tinggi makin bagus (hijau). */
  tone: "load" | "quality";
};

function color(tone: Row["tone"], v: number): string {
  const score = tone === "load" ? 6 - v : v; // samakan arah: besar = bagus
  if (score >= 3.75) return "bg-good";
  if (score >= 2.75) return "bg-mid";
  return "bg-bad";
}

export function RatingBreakdown({ rows }: { rows: Row[] }) {
  return (
    <dl className="space-y-3.5">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-sm font-medium">{r.label}</dt>
            <dd className="text-sm tabular-nums text-muted">{r.value !== null ? `${r.value.toFixed(1)} / 5` : "belum ada"}</dd>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken"
            role="img"
            aria-label={`${r.label}: ${r.value !== null ? r.value.toFixed(1) : "belum ada"} dari 5. ${r.hint}`}
          >
            {r.value !== null && (
              <div className={cn("h-full rounded-full", color(r.tone, r.value))} style={{ width: `${(r.value / 5) * 100}%` }} />
            )}
          </div>
          <p className="mt-1 text-xs text-muted">{r.hint}</p>
        </div>
      ))}
    </dl>
  );
}
