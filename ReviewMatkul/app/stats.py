from __future__ import annotations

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
