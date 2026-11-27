"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { COURSE_TYPES, PRODI, SEMESTERS } from "@/lib/constants";
import { btnPrimary, btnSecondary, inputCls, selectCls } from "@/lib/ui";
import { courseSchema, type FieldErrors } from "@/lib/validation";
import { Field } from "./Field";

export function AddCourseForm({ prefillName, onDone }: { prefillName?: string; onDone: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState(prefillName ?? "");
  const [sks, setSks] = useState("3");
  const [prodi, setProdi] = useState<string>("IK");
  const [type, setType] = useState<string>("WAJIB");
  const [semester, setSemester] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [existingId, setExistingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setExistingId(null);

    const parsed = courseSchema.safeParse({
      code,
      name,
      sks: Number(sks),
      prodi,
      type,
      semester: type === "WAJIB" && semester ? Number(semester) : undefined,
      website,
    });
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      return;
    }
    setErrors({});
    setBusy(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Gagal menambahkan matkul.");
        if (typeof data.existingId === "number") setExistingId(data.existingId);
        return;
      }
      onDone();
      router.push(`/courses/${data.id}`);
      router.refresh();
    } catch {
      setFormError("Koneksi bermasalah. Periksa internet kamu, lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode matkul" htmlFor="ac-code" error={errors.code?.[0]} hint="Contoh: CSGE601020">
          <input
            id="ac-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={inputCls}
            autoComplete="off"
            autoCapitalize="characters"
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code ? "ac-code-error" : undefined}
          />
        </Field>
        <Field label="SKS" htmlFor="ac-sks" error={errors.sks?.[0]}>
          <select id="ac-sks" value={sks} onChange={(e) => setSks(e.target.value)} className={`${selectCls} w-full`}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} SKS
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Nama matkul" htmlFor="ac-name" error={errors.name?.[0]}>
        <input
          id="ac-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputCls}
          autoComplete="off"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "ac-name-error" : undefined}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Program studi" htmlFor="ac-prodi" error={errors.prodi?.[0]}>
          <select id="ac-prodi" value={prodi} onChange={(e) => setProdi(e.target.value)} className={`${selectCls} w-full`}>
            {PRODI.map((p) => (
              <option key={p.value} value={p.value}>
                {p.value} ({p.label})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Jenis" htmlFor="ac-type" error={errors.type?.[0]}>
          <select id="ac-type" value={type} onChange={(e) => setType(e.target.value)} className={`${selectCls} w-full`}>
            {COURSE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {type === "WAJIB" && (
        <Field label="Semester" htmlFor="ac-semester" optional error={errors.semester?.[0]}>
          <select
            id="ac-semester"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className={`${selectCls} w-full sm:w-48`}
          >
            <option value="">Tidak tahu</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
        </Field>
      )}

      {/* Honeypot: disembunyikan dari manusia, sering diisi bot. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="ac-website">Website</label>
        <input id="ac-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {formError}{" "}
          {existingId !== null && (
            <Link href={`/courses/${existingId}`} onClick={onDone} className="font-semibold underline">
              Buka matkul tersebut
            </Link>
          )}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onDone} className={btnSecondary}>
          Batal
        </button>
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {busy ? "Menyimpan" : "Simpan matkul"}
        </button>
      </div>
    </form>
  );
}
