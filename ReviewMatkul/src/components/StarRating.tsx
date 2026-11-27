import { Star } from "lucide-react";
import { STAR_EMPTY, STAR_FILLED } from "@/lib/ui";

/** Tampilan bintang (mendukung pecahan, misalnya 4.3). Tidak interaktif. */
export function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  const pct = (Math.max(0, Math.min(5, value)) / 5) * 100;
  const stars = [1, 2, 3, 4, 5];
  const dim = { width: size, height: size };

  return (
    <span role="img" aria-label={`Rating ${value.toFixed(1)} dari 5`} className="relative inline-flex">
      <span className="flex gap-0.5" aria-hidden>
        {stars.map((n) => (
          <Star key={n} style={dim} className={STAR_EMPTY} />
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }} aria-hidden>
        <span className="flex w-max gap-0.5">
          {stars.map((n) => (
            <Star key={n} style={dim} className={`shrink-0 ${STAR_FILLED}`} />
          ))}
        </span>
      </span>
    </span>
  );
}
