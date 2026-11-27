import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const courseId = Number(id);
  if (!Number.isInteger(courseId)) {
    return NextResponse.json({ error: "Matkul tidak ditemukan." }, { status: 404 });
  }

  if (!rateLimit(`review:${clientKey(req)}`, 8, 10 * 60 * 1000).ok) {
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

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Periksa kembali isian form.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const v = parsed.data;
  if (v.website) return NextResponse.json({ error: "Permintaan ditolak." }, { status: 400 });

  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!course) return NextResponse.json({ error: "Matkul tidak ditemukan." }, { status: 404 });

  const lecturerName = v.lecturer?.replace(/\s+/g, " ").trim() ?? "";

  try {
    const review = await prisma.$transaction(async (tx) => {
      let lecturerId: number | null = null;

      if (lecturerName) {
        // SQLite membedakan huruf besar/kecil pada unique, jadi cocokkan manual tanpa memedulikan kapitalisasi.
        const candidates = await tx.lecturer.findMany({ where: { name: { contains: lecturerName } } });
        const found = candidates.find((l) => l.name.toLowerCase() === lecturerName.toLowerCase());
        const lecturer = found ?? (await tx.lecturer.create({ data: { name: lecturerName } }));
        lecturerId = lecturer.id;
        await tx.course.update({
          where: { id: courseId },
          data: { lecturers: { connect: { id: lecturer.id } } },
        });
      }

      return tx.review.create({
        data: {
          courseId,
          lecturerId,
          authorName: v.anonymous ? null : (v.displayName ?? null),
          overall: v.overall,
          difficulty: v.difficulty,
          workload: v.workload,
          teaching: v.teaching ?? null,
          grading: v.grading ?? null,
          semesterTaken: v.semesterTaken,
          tags: v.tags.join(","),
          body: v.body,
        },
        select: { id: true },
      });
    });

    return NextResponse.json({ ok: true, id: review.id }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Terjadi kesalahan di server." }, { status: 500 });
  }
}
