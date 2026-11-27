import { loadLevel, type LoadLevel } from "@/lib/stats";

const CONFIG: Record<LoadLevel, { label: string; badge: string; seg: string }> = {
  santai: { label: "Santai", badge: "bg-goodbg text-good", seg: "bg-good" },
  sedang: { label: "Sedang", badge: "bg-midbg text-mid", seg: "bg-mid" },
  berat: { label: "Berat", badge: "bg-badbg text-bad", seg: "bg-bad" },
};

/** Badge beban matkul: meter lima segmen + label berwarna. */
export function WorkloadBadge({ load }: { load: number | null }) {
  const level = loadLevel(load);
  if (level === null || load === null) {
    return (
      <span className="inline-flex items-center rounded-full bg-sunken px-2.5 py-1 text-xs font-medium text-muted">
        Belum dinilai
      </span>
    );
  }

  const cfg = CONFIG[level];
  const filled = Math.max(1, Math.round(load));

  return (
    <span
      title={`Rata-rata kesulitan dan beban tugas: ${load.toFixed(1)} dari 5`}
      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.badge}`}
    >
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`w-1 rounded-sm ${n <= filled ? cfg.seg : "bg-current opacity-20"}`}
            style={{ height: 6 + n * 2 }}
          />
        ))}
      </span>
      {cfg.label}
    </span>
  );
}
