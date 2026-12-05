"""Rencana Semester: fitur unik Review Matkul.

Mahasiswa memilih matkul yang mau diambil semester depan. Aplikasi lalu
menghitung total SKS, tingkat beban gabungan (dibobot SKS), dan memberi
peringatan: batas SKS, terlalu banyak matkul berat, serta prasyarat yang
tidak mungkin dipenuhi karena diambil di semester yang sama.

Logika ada di fungsi murni `analyze()` supaya mudah diuji tanpa database.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

from .stats import load_level

SESSION_KEY = "plan"
MAX_SKS = 24  # batas umum SKS per semester (berbeda per kampus dan IP)
HEAVY_SKS_LIMIT = 9  # total SKS matkul "berat" yang masih nyaman


@dataclass(frozen=True)
class Prereq:
    id: int
    code: str
    name: str


@dataclass(frozen=True)
class PlanItem:
    id: int
    code: str
    name: str
    sks: int
    load: Optional[float]
    prereqs: tuple[Prereq, ...] = ()

    @property
    def level(self) -> Optional[str]:
        return load_level(self.load)


@dataclass
class PlanSummary:
    total_sks: int = 0
    load: Optional[float] = None  # rata-rata beban dibobot SKS, hanya dari matkul yang sudah dinilai
    level: Optional[str] = None
    unrated: list[PlanItem] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)  # tidak mungkin dijalankan
    warnings: list[str] = field(default_factory=list)  # sebaiknya dipertimbangkan ulang
    notes: list[str] = field(default_factory=list)  # pengingat


def analyze(items: list[PlanItem]) -> PlanSummary:
    s = PlanSummary()
    if not items:
        return s

    s.total_sks = sum(i.sks for i in items)

    rated = [i for i in items if i.load is not None]
    rated_sks = sum(i.sks for i in rated)
    if rated_sks:
        s.load = sum(i.load * i.sks for i in rated) / rated_sks
        s.level = load_level(s.load)
    s.unrated = [i for i in items if i.load is None]

    if s.total_sks > MAX_SKS:
        s.warnings.append(f"Total {s.total_sks} SKS melewati batas umum {MAX_SKS} SKS per semester.")

    heavy = sorted((i for i in items if i.level == "berat"), key=lambda i: -i.load)
    heavy_sks = sum(i.sks for i in heavy)
    if heavy_sks >= HEAVY_SKS_LIMIT:
        s.warnings.append(
            f"Ada {len(heavy)} matkul berat dengan total {heavy_sks} SKS. "
            f"Pertimbangkan memindahkan {heavy[0].name} ke semester lain."
        )

    in_plan = {i.id for i in items}
    for i in items:
        for p in i.prereqs:
            if p.id in in_plan:
                s.errors.append(f"{i.name} membutuhkan {p.name}, jadi keduanya tidak bisa diambil di semester yang sama.")
            else:
                s.notes.append(f"{i.name} butuh {p.name}. Pastikan sudah kamu lulus.")

    if s.unrated:
        names = ", ".join(i.name for i in s.unrated)
        s.notes.append(f"Belum ada review untuk {names}, jadi tidak masuk hitungan beban.")
    return s


def get_plan_ids(session) -> list[int]:
    ids = session.get(SESSION_KEY, [])
    return [i for i in ids if isinstance(i, int)]


def toggle(session, course_id: int) -> bool:
    """Tambah atau hapus matkul dari rencana. Mengembalikan True jika kini ada di rencana."""
    ids = get_plan_ids(session)
    if course_id in ids:
        ids.remove(course_id)
        added = False
    else:
        ids.append(course_id)
        added = True
    session[SESSION_KEY] = ids
    return added


def add_many(session, course_ids: list[int]) -> int:
    ids = get_plan_ids(session)
    new = [i for i in course_ids if i not in ids]
    session[SESSION_KEY] = ids + new
    return len(new)


def clear(session) -> None:
    session[SESSION_KEY] = []
