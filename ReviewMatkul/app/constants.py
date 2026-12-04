from __future__ import annotations

from datetime import datetime
from typing import Optional

PRODI = [
    {"value": "IK", "label": "Ilmu Komputer"},
    {"value": "SI", "label": "Sistem Informasi"},
    {"value": "KA", "label": "Kecerdasan Artifisial"},
    {"value": "IK KKI", "label": "Ilmu Komputer KKI"},
]
PRODI_VALUES = tuple(p["value"] for p in PRODI)

COURSE_TYPES = [
    {"value": "WAJIB", "label": "Wajib"},
    {"value": "PILIHAN", "label": "Pilihan"},
]
COURSE_TYPE_VALUES = tuple(t["value"] for t in COURSE_TYPES)

SORTS = [
    {"value": "rating", "label": "Rating tertinggi"},
    {"value": "reviews", "label": "Paling banyak direview"},
    {"value": "chill", "label": "Paling santai"},
]
SORT_VALUES = tuple(s["value"] for s in SORTS)

SEMESTERS = (1, 2, 3, 4, 5, 6, 7, 8)

TAGS = (
    "BanyakTugas",
    "DosenEnak",
    "AutoA",
    "CodingHeavy",
    "BanyakBaca",
    "ProyekKelompok",
    "UjianSusah",
    "MateriBerat",
    "MathHeavy",
    "AbsenKetat",
    "SeruBanget",
    "SantaiAja",
)


def program_label(p: dict) -> str:
    if p.get("type") == "WAJIB":
        sem = p.get("semester")
        return f"Wajib, sem {sem}" if sem else "Wajib"
    return "Pilihan"


def semester_taken_options(now: Optional[datetime] = None) -> list[str]:
    """Daftar 'Ganjil 2026/2027', 'Genap 2025/2026', ... dari yang terbaru."""
    if now is None:
        now = datetime.now()
    month = now.month
    start_year = now.year if month >= 8 else now.year - 1
    out: list[str] = []
    if month < 8:
        out.append(f"Genap {start_year}/{start_year + 1}")
    for y in range(start_year, start_year - 7, -1):
        out.append(f"Ganjil {y}/{y + 1}")
        out.append(f"Genap {y - 1}/{y}")
    return out[:-1]
