"use client";

import { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { cn } from "@/lib/cn";

export function HelpfulButton({ reviewId, initial }: { reviewId: number; initial: number }) {
  const [count, setCount] = useState(initial);
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = `helpful:${reviewId}`;

  // Tanpa akun, "sudah memilih" hanya diingat di browser ini.
  useEffect(() => {
    try {
      setVoted(localStorage.getItem(key) === "1");
    } catch {
      /* penyimpanan diblokir */
    }
  }, [key]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: voted ? "remove" : "add" }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { helpful: number };
      setCount(data.helpful);
      const next = !voted;
      setVoted(next);
      try {
        if (next) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {
        /* abaikan */
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={voted}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors disabled:opacity-60",
        voted ? "border-brand bg-brand/25 font-semibold" : "border-line hover:bg-sunken",
      )}
    >
      <ThumbsUp className={cn("h-4 w-4", voted && "fill-brand stroke-[#C99700]")} aria-hidden />
      Membantu
      <span className="tabular-nums text-muted">{count}</span>
    </button>
  );
}
