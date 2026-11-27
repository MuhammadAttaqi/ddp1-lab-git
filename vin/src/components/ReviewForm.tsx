"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { semesterTakenOptions, TAGS } from "@/lib/constants";
import { btnPrimary, btnSecondary, inputCls, selectCls } from "@/lib/ui";
import { reviewSchema, type FieldErrors } from "@/lib/validation";
import { Field } from "./Field";
import { StarInput } from "./StarInput";

type Props = {
  courseId: number;
  lecturers: string[];
  onCancel: () => void;
  onSent: () => void;
};

const MAX_TAGS = 5;
const MAX_BODY = 1500;

export function ReviewForm({ courseId, lecturers, onCancel, onSent }: Props) {
  const router = useRouter();
  const uid = useId();
  const semesters = useMemo(() => semesterTakenOptions(), []);

  const [anonymous, setAnonymous] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [overall, setOverall] = useState(0);
  const [difficulty, setDifficulty] = useState(0);
  const [workload, setWorkload] = useState(0);
  const [teaching, setTeaching] = useState(0);
  const [grading, setGrading] = useState(0);
  const [lecturer, setLecturer] = useState("");
  const [semesterTaken, setSemesterTaken] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const id = (s: string) => `${uid}-${s}`;

  function toggleTag(tag: string) {
    setTags((cur) => {
      if (cur.includes(tag)) return cur.filter((t) => t !== tag);
      return cur.length >= MAX_TAGS ? cur : [...cur, tag];
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = reviewSchema.safeParse({
      anonymous,
      displayName: anonymous ? undefined : displayName,
      overall,
      difficulty,
      workload,
      teaching: teaching || undefined,
      grading: grading || undefined,
      lecturer: lecturer || undefined,
      semesterTaken,
      tags,
      body,
      website,
    });

    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors as FieldErrors;
      setErrors(fe);
      setFormError("Beberapa isian belum lengkap. Cek bagian yang bertanda merah.");
      return;
    }
    setErrors({});
    setBusy(true);

    try {
      const res = await fetch(`/api/courses/${courseId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Gagal mengirim review.");
        return;
      }
      onSent();
      router.refresh();
    } catch {
      setFormError("Koneksi bermasalah. Periksa internet kamu, lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium">Tampil sebagai</legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {[
            { value: true, label: "Anonim", hint: "Namamu tidak ditampilkan" },
            { value: false, label: "Nama panggilan", hint: "Tampilkan alias di review" },
          ].map((opt) => (
            <label
              key={String(opt.value)}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm",
                anonymous === opt.value ? "border-ink bg-sunken" : "border-line",
              )}
            >
              <input
                type="radio"
                name={id("identity")}
                checked={anonymous === opt.value}
                onChange={() => setAnonymous(opt.value)}
                className="mt-0.5 accent-[rgb(var(--ink))]"
              />
              <span>
                <span className="block font-medium">{opt.label}</span>
                <span className="block text-xs text-muted">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {!anonymous && (
          <div className="mt-3">
            <Field label="Nama panggilan" htmlFor={id("name")} error={errors.displayName?.[0]}>
              <input
                id={id("name")}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                className={inputCls}
                autoComplete="off"
                aria-invalid={Boolean(errors.displayName)}
              />
            </Field>
          </div>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <StarInput name={id("overall")} legend="Keseluruhan" value={overall} onChange={setOverall} low="buruk" high="sangat bagus" error={errors.overall?.[0]} />
        <StarInput name={id("difficulty")} legend="Tingkat kesulitan" value={difficulty} onChange={setDifficulty} low="mudah" high="sangat sulit" error={errors.difficulty?.[0]} />
        <StarInput name={id("workload")} legend="Beban tugas" value={workload} onChange={setWorkload} low="ringan" high="sangat berat" error={errors.workload?.[0]} />
        <StarInput name={id("teaching")} legend="Kejelasan mengajar" value={teaching} onChange={setTeaching} low="membingungkan" high="sangat jelas" optional />
        <StarInput name={id("grading")} legend="Keadilan nilai" value={grading} onChange={setGrading} low="tidak adil" high="sangat adil" optional />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Dosen" htmlFor={id("lecturer")} optional error={errors.lecturer?.[0]} hint="Pilih dari daftar atau ketik nama baru">
          <input
            id={id("lecturer")}
            list={id("lecturers")}
            value={lecturer}
            onChange={(e) => setLecturer(e.target.value)}
            maxLength={80}
            className={inputCls}
            autoComplete="off"
          />
          <datalist id={id("lecturers")}>
            {lecturers.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </Field>
        <Field label="Semester saat mengambil" htmlFor={id("semester")} error={errors.semesterTaken?.[0]}>
          <select
            id={id("semester")}
            value={semesterTaken}
            onChange={(e) => setSemesterTaken(e.target.value)}
            className={`${selectCls} w-full`}
            aria-invalid={Boolean(errors.semesterTaken)}
          >
            <option value="">Pilih semester</option>
            {semesters.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">
          Tag <span className="font-normal text-muted">(maksimal {MAX_TAGS}, terpilih {tags.length})</span>
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {TAGS.map((tag) => {
            const selected = tags.includes(tag);
            const disabled = !selected && tags.length >= MAX_TAGS;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => toggleTag(tag)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  selected ? "border-brand bg-brand font-semibold text-brandink" : "border-line hover:bg-sunken",
                )}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field label="Cerita dan tips" htmlFor={id("body")} error={errors.body?.[0]}>
        <textarea
          id={id("body")}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          maxLength={MAX_BODY}
          placeholder="Seperti apa kelasnya, bagaimana ujian dan tugasnya, dan apa yang sebaiknya dipersiapkan?"
          className={`${inputCls} resize-y`}
          aria-invalid={Boolean(errors.body)}
        />
        <p className="mt-1 text-right text-xs text-muted">
          {body.length}/{MAX_BODY}
        </p>
      </Field>

      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={id("website")}>Website</label>
        <input id={id("website")} tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Batal
        </button>
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {busy ? "Mengirim" : "Kirim review"}
        </button>
      </div>
    </form>
  );
}
