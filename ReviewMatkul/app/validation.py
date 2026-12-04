from __future__ import annotations

import re
from typing import Any, Optional

from .constants import COURSE_TYPE_VALUES, PRODI_VALUES, TAGS

CODE_RE = re.compile(r"^[A-Z]{2,6}[0-9]{3,8}$")
SEMESTER_TAKEN_RE = re.compile(r"^(Ganjil|Genap) \d{4}/\d{4}$")


def validate_course_payload(data: Any) -> tuple[Optional[dict[str, Any]], dict[str, list[str]]]:
    if not isinstance(data, dict):
        return None, {"_form": ["Format permintaan tidak valid."]}

    errors: dict[str, list[str]] = {}

    code = str(data.get("code") or "").strip().upper()
    if not CODE_RE.match(code):
        errors["code"] = ["Format kode tidak valid. Contoh: CSGE601020"]

    name = str(data.get("name") or "").strip()
    if len(name) < 3:
        errors["name"] = ["Nama minimal 3 karakter"]
    elif len(name) > 120:
        errors["name"] = ["Nama maksimal 120 karakter"]

    raw_sks = data.get("sks")
    sks: Optional[int] = None
    try:
        if isinstance(raw_sks, bool) or raw_sks is None or raw_sks == "":
            raise ValueError()
        sks_val = int(raw_sks)
        if str(raw_sks).strip() != str(sks_val) and not isinstance(raw_sks, int):
            raise ValueError()
        if sks_val < 1:
            errors["sks"] = ["Minimal 1 SKS"]
        elif sks_val > 6:
            errors["sks"] = ["Maksimal 6 SKS"]
        else:
            sks = sks_val
    except (ValueError, TypeError):
        errors["sks"] = ["Pilih jumlah SKS"]

    prodi = data.get("prodi")
    if prodi not in PRODI_VALUES:
        errors["prodi"] = ["Pilih program studi"]

    course_type = data.get("type")
    if course_type not in COURSE_TYPE_VALUES:
        errors["type"] = ["Pilih jenis matkul"]

    semester: Optional[int] = None
    raw_sem = data.get("semester")
    if raw_sem is not None and raw_sem != "":
        try:
            sem_val = int(raw_sem)
            if 1 <= sem_val <= 8:
                semester = sem_val
            else:
                errors["semester"] = ["Semester harus antara 1 sampai 8"]
        except (ValueError, TypeError):
            errors["semester"] = ["Semester tidak valid"]

    website = str(data.get("website") or "")

    if errors:
        return None, errors

    return {
        "code": code,
        "name": name,
        "sks": sks,
        "prodi": prodi,
        "type": course_type,
        "semester": semester,
        "website": website,
    }, {}


def _parse_star(val: Any, required: bool) -> tuple[Optional[int], Optional[str]]:
    if val is None or val == "" or val == 0:
        if required:
            return None, "Pilih rating"
        return None, None
    try:
        if isinstance(val, bool):
            raise ValueError()
        n = int(val)
        if 1 <= n <= 5:
            return n, None
        return None, "Pilih rating"
    except (ValueError, TypeError):
        return None, "Pilih rating"


def validate_review_payload(data: Any) -> tuple[Optional[dict[str, Any]], dict[str, list[str]]]:
    if not isinstance(data, dict):
        return None, {"_form": ["Format permintaan tidak valid."]}

    errors: dict[str, list[str]] = {}

    anonymous = bool(data.get("anonymous", True))
    display_name_raw = data.get("displayName")
    display_name = str(display_name_raw).strip() if display_name_raw is not None else ""
    if len(display_name) > 40:
        errors["displayName"] = ["Maksimal 40 karakter"]
    elif not anonymous and not display_name:
        errors["displayName"] = ["Isi nama panggilan, atau pilih anonim"]

    overall, err = _parse_star(data.get("overall"), required=True)
    if err:
        errors["overall"] = [err]

    difficulty, err = _parse_star(data.get("difficulty"), required=True)
    if err:
        errors["difficulty"] = [err]

    workload, err = _parse_star(data.get("workload"), required=True)
    if err:
        errors["workload"] = [err]

    teaching, err = _parse_star(data.get("teaching"), required=False)
    if err:
        errors["teaching"] = [err]

    grading, err = _parse_star(data.get("grading"), required=False)
    if err:
        errors["grading"] = [err]

    lecturer_raw = data.get("lecturer")
    lecturer = str(lecturer_raw).strip() if lecturer_raw is not None else ""
    if len(lecturer) > 80:
        errors["lecturer"] = ["Maksimal 80 karakter"]

    semester_taken = str(data.get("semesterTaken") or "")
    if not SEMESTER_TAKEN_RE.match(semester_taken):
        errors["semesterTaken"] = ["Pilih semester saat kamu mengambil matkul ini"]

    raw_tags = data.get("tags")
    tags: list[str] = []
    if raw_tags is None:
        tags = []
    elif not isinstance(raw_tags, list):
        errors["tags"] = ["Format tag tidak valid"]
    else:
        for t in raw_tags:
            if t not in TAGS:
                errors["tags"] = ["Tag tidak dikenal"]
                break
            if t not in tags:
                tags.append(t)
        if len(tags) > 5:
            errors["tags"] = ["Maksimal 5 tag"]

    body = str(data.get("body") or "").strip()
    if len(body) < 20:
        errors["body"] = ["Tulis minimal 20 karakter supaya review berguna"]
    elif len(body) > 1500:
        errors["body"] = ["Maksimal 1500 karakter"]

    website = str(data.get("website") or "")

    if errors:
        return None, errors

    return {
        "anonymous": anonymous,
        "displayName": display_name if (not anonymous and display_name) else None,
        "overall": overall,
        "difficulty": difficulty,
        "workload": workload,
        "teaching": teaching,
        "grading": grading,
        "lecturer": lecturer or None,
        "semesterTaken": semester_taken,
        "tags": tags,
        "body": body,
        "website": website,
    }, {}
