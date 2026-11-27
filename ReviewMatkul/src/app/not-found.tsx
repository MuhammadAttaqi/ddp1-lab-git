import Link from "next/link";
import { btnPrimary } from "@/lib/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Matkul tidak ditemukan</h1>
      <p className="mt-3 text-muted">Tautannya mungkin salah, atau matkul ini sudah dihapus.</p>
      <Link href="/" className={`${btnPrimary} mt-6`}>
        Lihat semua matkul
      </Link>
    </div>
  );
}
