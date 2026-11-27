"use client";

import { btnPrimary } from "@/lib/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Halaman gagal dimuat</h1>
      <p className="mt-3 text-muted">
        Biasanya ini berarti database belum dibuat. Jalankan <code className="rounded bg-sunken px-1.5 py-0.5">npm run db:setup</code>{" "}
        lalu muat ulang.
      </p>
      <button type="button" onClick={reset} className={`${btnPrimary} mt-6`}>
        Coba lagi
      </button>
    </div>
  );
}
