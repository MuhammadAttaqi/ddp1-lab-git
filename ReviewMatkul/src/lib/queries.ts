import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import type { Filters } from "./filters";
import { summarize, type Summary } from "./stats";

export type CourseListItem = {
  id: number;
  code: string;
  name: string;
  sks: number;
  verified: boolean;
  programs: { prodi: string; type: string; semester: number | null }[];
  summary: Summary;
};

function byName(a: CourseListItem, b: CourseListItem) {
  return a.name.localeCompare(b.name, "id");
}

export async function listCourses(f: Filters): Promise<CourseListItem[]> {
  const and: Prisma.CourseWhereInput[] = [];

  if (f.q) {
    and.push({
      OR: [
        { name: { contains: f.q } },
        { code: { contains: f.q } },
        { topics: { contains: f.q } },
        { lecturers: { some: { name: { contains: f.q } } } },
      ],
    });
  }

  // Prodi, jenis, dan semester harus cocok pada baris program yang sama.
  const program: Prisma.CourseProgramWhereInput = {};
  if (f.prodi) program.prodi = f.prodi;
  if (f.type) program.type = f.type;
  if (f.semester) program.semester = f.semester;
  if (Object.keys(program).length > 0) and.push({ programs: { some: program } });

  const rows = await prisma.course.findMany({
    where: { AND: and },
    select: {
      id: true,
      code: true,
      name: true,
      sks: true,
      verified: true,
      programs: { select: { prodi: true, type: true, semester: true }, orderBy: { prodi: "asc" } },
      reviews: { select: { overall: true, difficulty: true, workload: true, teaching: true, grading: true } },
    },
  });

  const items: CourseListItem[] = rows.map(({ reviews, ...c }) => ({ ...c, summary: summarize(reviews) }));

  const byCount = (a: CourseListItem, b: CourseListItem) => b.summary.count - a.summary.count;

  items.sort((a, b) => {
    if (f.sort === "reviews") return byCount(a, b) || byName(a, b);

    if (f.sort === "chill") {
      const la = a.summary.load;
      const lb = b.summary.load;
      if (la === null && lb === null) return byName(a, b);
      if (la === null) return 1;
      if (lb === null) return -1;
      return la - lb || byCount(a, b) || byName(a, b);
    }

    const ra = a.summary.overall;
    const rb = b.summary.overall;
    if (ra === null && rb === null) return byName(a, b);
    if (ra === null) return 1;
    if (rb === null) return -1;
    return rb - ra || byCount(a, b) || byName(a, b);
  });

  return items;
}

export type ReviewOrder = "terbaru" | "membantu";

export async function getCourse(id: number, order: ReviewOrder) {
  return prisma.course.findUnique({
    where: { id },
    include: {
      programs: { orderBy: { prodi: "asc" } },
      prerequisites: { select: { id: true, code: true, name: true }, orderBy: { name: "asc" } },
      requiredFor: { select: { id: true, code: true, name: true }, orderBy: { name: "asc" } },
      lecturers: { orderBy: { name: "asc" } },
      reviews: {
        include: { lecturer: true },
        orderBy:
          order === "membantu"
            ? [{ helpful: "desc" }, { createdAt: "desc" }]
            : [{ createdAt: "desc" }],
      },
    },
  });
}
