from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from typing import Iterable, Optional


@dataclass
class Summary:
    count: int
    overall: Optional[float]
    difficulty: Optional[float]
    workload: Optional[float]
    teaching: Optional[float]
    grading: Optional[float]
    load: Optional[float]


def _avg(xs: list[float]) -> Optional[float]:
    if not xs:
        return None
    return sum(xs) / len(xs)


def summarize(reviews: Iterable[dict]) -> Summary:
    rev_list = list(reviews)
    difficulty = _avg([float(r["difficulty"]) for r in rev_list])
    workload = _avg([float(r["workload"]) for r in rev_list])
    overall = _avg([float(r["overall"]) for r in rev_list])
    teaching = _avg([float(r["teaching"]) for r in rev_list if r["teaching"] is not None])
    grading = _avg([float(r["grading"]) for r in rev_list if r["grading"] is not None])
    load = (difficulty + workload) / 2.0 if (difficulty is not None and workload is not None) else None
    return Summary(
        count=len(rev_list),
        overall=overall,
        difficulty=difficulty,
        workload=workload,
        teaching=teaching,
        grading=grading,
        load=load,
    )


def load_level(load: Optional[float]) -> Optional[str]:
    if load is None:
        return None
    if load < 2.5:
        return "santai"
    if load < 3.5:
        return "sedang"
    return "berat"


PRIOR_WEIGHT = 3  # "jumlah review semu" untuk peringkat tertimbang


def weighted_rating(avg: Optional[float], count: int, prior_mean: float, m: int = PRIOR_WEIGHT) -> Optional[float]:
    """Rata-rata Bayesian: menarik rating yang reviewnya sedikit ke rata-rata global.

    Tanpa ini, matkul dengan 1 review bintang 5 akan mengalahkan matkul dengan 40 review rata-rata 4,8.
    Rumus: (v / (v + m)) * R + (m / (v + m)) * C. Nilai yang ditampilkan ke pengguna tetap rata-rata asli.
    """
    if avg is None or count <= 0:
        return None
    return (count / (count + m)) * avg + (m / (count + m)) * prior_mean


def _split_tags(value: Optional[str]) -> list[str]:
    return [t.strip() for t in (value or "").split(",") if t.strip()]


def top_tags(reviews: Iterable[dict], limit: int = 6) -> list[tuple[str, int]]:
    counter: Counter[str] = Counter()
    for r in reviews:
        counter.update(_split_tags(r.get("tags")))
    return sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))[:limit]


def lecturer_breakdown(reviews: Iterable[dict]) -> list[dict]:
    """Rata-rata rating per dosen untuk satu matkul, supaya bisa dibandingkan berdampingan."""
    groups: dict[str, list[dict]] = defaultdict(list)
    for r in reviews:
        lecturer = r.get("lecturer")
        if lecturer and lecturer.get("name"):
            groups[lecturer["name"]].append(r)
    rows = []
    for name, rs in groups.items():
        s = summarize(rs)
        rows.append({"name": name, "summary": s, "level": load_level(s.load)})
    rows.sort(key=lambda row: (-row["summary"].count, row["name"]))
    return rows
