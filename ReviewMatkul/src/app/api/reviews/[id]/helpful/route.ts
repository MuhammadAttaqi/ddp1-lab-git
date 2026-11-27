import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reviewId = Number(id);
  if (!Number.isInteger(reviewId)) {
    return NextResponse.json({ error: "Review tidak ditemukan." }, { status: 404 });
  }

  if (!rateLimit(`helpful:${clientKey(req)}`, 60, 10 * 60 * 1000).ok) {
    return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  }

  let action: unknown;
  try {
    action = ((await req.json()) as { action?: unknown }).action;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }
  if (action !== "add" && action !== "remove") {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }

  const exists = await prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Review tidak ditemukan." }, { status: 404 });

  if (action === "add") {
    await prisma.review.update({ where: { id: reviewId }, data: { helpful: { increment: 1 } } });
  } else {
    await prisma.review.updateMany({
      where: { id: reviewId, helpful: { gt: 0 } },
      data: { helpful: { decrement: 1 } },
    });
  }

  const updated = await prisma.review.findUnique({ where: { id: reviewId }, select: { helpful: true } });
  return NextResponse.json({ helpful: updated?.helpful ?? 0 });
}
