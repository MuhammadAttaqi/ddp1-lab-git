"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { COURSE_TYPES, PRODI, SEMESTERS, SORTS } from "@/lib/constants";
import { hasActiveFilters, type Filters } from "@/lib/filters";
import { selectCls } from "@/lib/ui";

export const CLEAR_FILTERS_EVENT = "filters:clear";

type Patch = Partial<Record<"q" | "prodi" | "type" | "semester" | "sort", string | undefined>>;

function chip(active: boolean) {
  return cn(
    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
    active ? "border-brand bg-brand font-semibold text-brandink" : "border-line bg-surface hover:bg-sunken",
  );
}

export function FilterBar({ current }: { current: Filters }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(current.q ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Selalu baca filter terbaru dari ref agar timer debounce tidak memakai nilai usang.
  const currentRef = useRef(current);
  currentRef.current = current;

  function push(patch: Patch) {
    const c = currentRef.current;
    const next: Patch = {
      q: c.q,
      prodi: c.prodi,
      type: c.type,
      semester: c.semester?.toString(),
      sort: c.sort,
      ...patch,
    };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) {
      if (v && !(k === "sort" && v === "rating")) params.set(k, v);
    }
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function onSearch(value: string) {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push({ q: value.trim() || undefined }), 350);
  }

  function clearAll() {
    clearTimeout(timer.current);
    setQ("");
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  // Tombol "Hapus filter" di tempat lain (misalnya state kosong) memberi tahu bar ini lewat event.
  useEffect(() => {
    window.addEventListener(CLEAR_FILTERS_EVENT, clearAll);
    return () => window.removeEventListener(CLEAR_FILTERS_EVENT, clearAll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const active = hasActiveFilters(current) || q !== "";

  return (
    <div className="space-y-4">
      <div className="relative">
        <label htmlFor="search" className="sr-only">
          Cari matkul
        </label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id="search"
          type="search"
          value={q}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Cari nama matkul, kode (CSGE601020), atau nama dosen"
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-surface py-3 pl-11 pr-11 text-base placeholder:text-muted/70"
        />
        {pending && (
          <Loader2 className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted" aria-label="Memuat" />
        )}
      </div>

      <div role="group" aria-label="Program studi" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!current.prodi} onClick={() => push({ prodi: undefined })} className={chip(!current.prodi)}>
          Semua prodi
        </button>
        {PRODI.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={current.prodi === p.value}
            title={p.label}
            onClick={() => push({ prodi: current.prodi === p.value ? undefined : p.value })}
            className={chip(current.prodi === p.value)}
          >
            {p.value}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div role="group" aria-label="Jenis matkul" className="flex gap-2">
          <button type="button" aria-pressed={!current.type} onClick={() => push({ type: undefined })} className={chip(!current.type)}>
            Semua jenis
          </button>
          {COURSE_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={current.type === t.value}
              onClick={() => push({ type: current.type === t.value ? undefined : t.value })}
              className={chip(current.type === t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-muted">
          Semester
          <select
            value={current.semester ?? ""}
            onChange={(e) => push({ semester: e.target.value || undefined })}
            className={selectCls}
          >
            <option value="">Semua</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted">
          Urutkan
          <select value={current.sort} onChange={(e) => push({ sort: e.target.value })} className={selectCls}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        {active && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden />
            Hapus filter
          </button>
        )}
      </div>
    </div>
  );
}
