import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { courseSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!rateLimit(`course:${clientKey(req)}`, 5, 10 * 60 * 1000).ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi dalam beberapa menit." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const parsed = courseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Periksa kembali isian form.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { code, name, sks, prodi, type, semester, website } = parsed.data;
  if (website) return NextResponse.json({ error: "Permintaan ditolak." }, { status: 400 });

  const existing = await prisma.course.findUnique({ where: { code }, select: { id: true } });
  if (existing) {
    return NextResponse.json(
      { error: "Kode matkul ini sudah terdaftar.", fieldErrors: { code: ["Kode ini sudah terdaftar."] }, existingId: existing.id },
      { status: 409 },
    );
  }

  try {
    const created = await prisma.course.create({
      data: {
        code,
        name,
        sks,
        verified: false,
        programs: { create: { prodi, type, semester: type === "WAJIB" ? (semester ?? null) : null } },
      },
      select: { id: true },
    });
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    // Dua orang menambahkan kode yang sama hampir bersamaan.
    if (typeof err === "object" && err !== null && "code" in err && err.code === "P2002") {
      return NextResponse.json({ error: "Kode matkul ini sudah terdaftar." }, { status: 409 });
    }
    console.error(err);
    return NextResponse.json({ error: "Terjadi kesalahan di server." }, { status: 500 });
  }
}
