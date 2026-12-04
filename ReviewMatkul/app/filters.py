from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Optional

from .constants import COURSE_TYPE_VALUES, PRODI_VALUES, SEMESTERS, SORT_VALUES


@dataclass
class Filters:
    q: Optional[str] = None
    prodi: Optional[str] = None
    type: Optional[str] = None
    semester: Optional[int] = None
    sort: str = "rating"


def parse_filters(params: Mapping[str, str]) -> Filters:
    raw_q = (params.get("q") or "").strip()[:80]
    q = raw_q if raw_q else None

    raw_prodi = params.get("prodi")
    prodi = raw_prodi if raw_prodi in PRODI_VALUES else None

    raw_type = params.get("type")
    course_type = raw_type if raw_type in COURSE_TYPE_VALUES else None

    semester: Optional[int] = None
    raw_sem = params.get("semester")
    if raw_sem and raw_sem.isdigit():
        sem_num = int(raw_sem)
        if sem_num in SEMESTERS:
            semester = sem_num

    raw_sort = params.get("sort")
    sort = raw_sort if raw_sort in SORT_VALUES else "rating"

    return Filters(q=q, prodi=prodi, type=course_type, semester=semester, sort=sort)


def has_active_filters(f: Filters) -> bool:
    return bool(f.q or f.prodi or f.type or f.semester or f.sort != "rating")
