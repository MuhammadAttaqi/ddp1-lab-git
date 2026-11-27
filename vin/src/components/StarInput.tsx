"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { STAR_EMPTY, STAR_FILLED } from "@/lib/ui";

type Props = {
  name: string;
  legend: string;
  value: number; // 0 = belum dipilih
  onChange: (value: number) => void;
  low: string;
  high: string;
  optional?: boolean;
  error?: string;
};

export function StarInput({ name, legend, value, onChange, low, high, optional, error }: Props) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium">
        {legend}
        {optional && <span className="ml-1 font-normal text-muted">(opsional)</span>}
      </legend>
      <div className="mt-1.5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              onClick={() => {
                // Klik bintang yang sama sekali lagi mengosongkan isian opsional.
                if (optional && value === n) onChange(0);
              }}
              aria-label={`${n} dari 5`}
              className="peer sr-only"
            />
            <Star
              className={cn(
                "h-7 w-7 rounded transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link",
                shown >= n ? STAR_FILLED : STAR_EMPTY,
              )}
              aria-hidden
            />
          </label>
        ))}
      </div>
      <div className="mt-1 flex max-w-[15rem] justify-between gap-3 text-xs text-muted">
        <span>1 = {low}</span>
        <span>5 = {high}</span>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-bad">
          {error}
        </p>
      )}
    </fieldset>
  );
}
