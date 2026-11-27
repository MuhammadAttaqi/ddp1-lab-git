"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, PenLine } from "lucide-react";
import { btnPrimary } from "@/lib/ui";
import { Modal } from "./Modal";
import { ReviewForm } from "./ReviewForm";

type Props = {
  courseId: number;
  courseName: string;
  lecturers: string[];
};

export function ReviewButton({ courseId, courseName, lecturers }: Props) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 6000);
    return () => clearTimeout(t);
  }, [sent]);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className={`${btnPrimary} w-full`}>
        <PenLine className="h-4 w-4" aria-hidden />
        Tulis review
      </button>
      <p role="status" className="mt-2 min-h-5 text-sm text-good">
        {sent && (
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            Review terkirim. Terima kasih sudah berbagi.
          </span>
        )}
      </p>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Tulis review"
        description={courseName}
      >
        <ReviewForm
          courseId={courseId}
          lecturers={lecturers}
          onCancel={() => setOpen(false)}
          onSent={() => {
            setOpen(false);
            setSent(true);
          }}
        />
      </Modal>
    </div>
  );
}
