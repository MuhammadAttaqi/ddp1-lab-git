"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { btnPrimary, btnSecondary } from "@/lib/ui";
import { AddCourseForm } from "./AddCourseForm";
import { Modal } from "./Modal";

type Props = {
  variant?: "primary" | "secondary";
  label?: string;
  prefillName?: string;
  /** Di layar kecil hanya tampilkan ikon agar header tidak sesak. */
  compactOnMobile?: boolean;
};

export function AddCourseButton({ variant = "primary", label = "Tambah matkul", prefillName, compactOnMobile }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={compactOnMobile ? label : undefined}
        className={cn(variant === "primary" ? btnPrimary : btnSecondary, compactOnMobile && "max-sm:h-9 max-sm:w-9 max-sm:p-0")}
      >
        <Plus className="h-4 w-4" aria-hidden />
        <span className={cn(compactOnMobile && "max-sm:hidden")}>{label}</span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Tambah matkul"
        description="Matkul yang kamu cari belum ada? Tambahkan di sini. Matkul baru diberi tanda belum diverifikasi."
      >
        <AddCourseForm prefillName={prefillName} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
