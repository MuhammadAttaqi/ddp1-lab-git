"""Impor atau perbarui daftar matkul dari CSV langsung ke database SQLite aplikasi.

Format kolom (baris pertama wajib header):

    code,name,sks,programs
    CSGE601020,Dasar-Dasar Pemrograman 1,4,IK:1;SI:1;KA:1
    CSIS604099,Topik Khusus Sistem Informasi,3,SI:P

`programs` berisi pasangan `PRODI:SEMESTER` untuk matkul wajib, atau `PRODI:P` untuk pilihan, dipisah titik koma.
Matkul dengan kode yang sudah ada diperbarui (upsert), dan seluruh berkas dibatalkan jika ada satu baris yang salah.

Pemakaian:
    python -m app.importer data/contoh_matkul.csv [--dry-run]
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from .constants import PRODI_VALUES
from .db import get_connection

CODE_RE = re.compile(r"^[A-Z]{2,6}[0-9]{3,8}$")


def parse_programs(raw: str) -> list[tuple[str, str, Optional[int]]]:
    out = []
    for part in filter(None, (p.strip() for p in raw.split(";"))):
        prodi, sep, rest = part.rpartition(":")
        prodi, rest = prodi.strip(), rest.strip().upper()
        if not sep or prodi not in PRODI_VALUES:
            raise ValueError(f"Prodi tidak dikenal pada '{part}'. Pilihan: {', '.join(PRODI_VALUES)}")
        if rest == "P":
            out.append((prodi, "PILIHAN", None))
        elif re.fullmatch(r"[1-8]", rest):
            out.append((prodi, "WAJIB", int(rest)))
        else:
            raise ValueError(f"Semester harus 1-8 atau P pada '{part}'")
    if not out:
        raise ValueError("Kolom programs kosong")
    return out


@dataclass
class ImportResult:
    created: int = 0
    updated: int = 0
    errors: list[str] = field(default_factory=list)


def import_courses(path: Path, dry_run: bool = False) -> ImportResult:
    result = ImportResult()
    with Path(path).open(encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))

    parsed = []
    for line_no, row in enumerate(rows, start=2):
        try:
            code = (row.get("code") or "").strip().upper()
            name = (row.get("name") or "").strip()
            sks = int(row.get("sks") or 0)
            if not CODE_RE.match(code):
                raise ValueError(f"Format kode tidak valid: '{code}'")
            if len(name) < 3:
                raise ValueError("Nama minimal 3 karakter")
            if not 1 <= sks <= 6:
                raise ValueError("SKS harus 1-6")
            parsed.append((code, name, sks, parse_programs(row.get("programs") or "")))
        except ValueError as exc:
            result.errors.append(f"Baris {line_no}: {exc}")
    if result.errors:
        return result  # tidak ada yang disimpan

    conn = get_connection()
    try:
        cur = conn.cursor()
        for code, name, sks, programs in parsed:
            existing = cur.execute("SELECT id FROM Course WHERE code = ?", (code,)).fetchone()
            if existing:
                course_id = int(existing["id"])
                cur.execute("UPDATE Course SET name = ?, sks = ?, verified = 1 WHERE id = ?", (name, sks, course_id))
                cur.execute("DELETE FROM CourseProgram WHERE courseId = ?", (course_id,))
                result.updated += 1
            else:
                cur.execute(
                    "INSERT INTO Course (code, name, sks, description, topics, verified, createdAt) VALUES (?, ?, ?, '', '', 1, ?)",
                    (code, name, sks, int(time.time() * 1000)),
                )
                course_id = int(cur.lastrowid)
                result.created += 1
            cur.executemany(
                "INSERT INTO CourseProgram (courseId, prodi, type, semester) VALUES (?, ?, ?, ?)",
                [(course_id, p, t, s) for p, t, s in programs],
            )
        if dry_run:
            conn.rollback()
        else:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
    return result


def main(argv: Optional[list[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Impor atau perbarui matkul dari CSV (code,name,sks,programs).")
    ap.add_argument("path", type=Path)
    ap.add_argument("--dry-run", action="store_true", help="Periksa saja, jangan simpan.")
    args = ap.parse_args(argv)
    if not args.path.exists():
        print(f"File tidak ditemukan: {args.path}", file=sys.stderr)
        return 2
    res = import_courses(args.path, args.dry_run)
    if res.errors:
        for e in res.errors:
            print(e, file=sys.stderr)
        print(f"{len(res.errors)} baris bermasalah. Tidak ada data yang disimpan.", file=sys.stderr)
        return 1
    verb = "Akan dibuat" if args.dry_run else "Dibuat"
    print(f"{verb}: {res.created}, diperbarui: {res.updated}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
