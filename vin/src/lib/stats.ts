export type RatingInput = {
  overall: number;
  difficulty: number;
  workload: number;
  teaching: number | null;
  grading: number | null;
};

export type Summary = {
  count: number;
  overall: number | null;
  difficulty: number | null;
  workload: number | null;
  teaching: number | null;
  grading: number | null;
  /** Rata-rata kesulitan dan beban tugas. Dipakai untuk badge Santai/Sedang/Berat. */
  load: number | null;
};

function avg(xs: number[]): number | null {
  if (xs.length === 0) return null;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function nonNull(xs: (number | null)[]): number[] {
  return xs.filter((x): x is number => x !== null);
}

export function summarize(reviews: RatingInput[]): Summary {
  const difficulty = avg(reviews.map((r) => r.difficulty));
  const workload = avg(reviews.map((r) => r.workload));
  return {
    count: reviews.length,
    overall: avg(reviews.map((r) => r.overall)),
    difficulty,
    workload,
    teaching: avg(nonNull(reviews.map((r) => r.teaching))),
    grading: avg(nonNull(reviews.map((r) => r.grading))),
    load: difficulty !== null && workload !== null ? (difficulty + workload) / 2 : null,
  };
}

export type LoadLevel = "santai" | "sedang" | "berat";

export function loadLevel(load: number | null): LoadLevel | null {
  if (load === null) return null;
  if (load < 2.5) return "santai";
  if (load < 3.5) return "sedang";
  return "berat";
}
