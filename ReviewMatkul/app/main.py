from __future__ import annotations

import sqlite3
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.middleware.sessions import SessionMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from .constants import (
    COURSE_TYPES,
    PRODI,
    SEMESTERS,
    SORTS,
    TAGS,
    program_label,
    semester_taken_options,
)
from .extra_routes import build_router
from .filters import has_active_filters, parse_filters
from .queries import (
    create_course,
    create_review,
    find_course_by_code,
    get_course,
    get_course_basic,
    list_courses,
    toggle_helpful,
)
from .planner import get_plan_ids
from .rate_limit import client_key, rate_limit
from .stats import lecturer_breakdown, load_level, summarize, top_tags
from .validation import validate_course_payload, validate_review_payload

BASE_DIR = Path(__file__).resolve().parent.parent

MONTHS_ID = (
    "",
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
)


def _to_datetime(val: Any) -> datetime:
    if isinstance(val, (int, float)):
        return datetime.fromtimestamp(val / 1000.0, tz=timezone.utc).astimezone()
    if isinstance(val, str) and val.isdigit():
        return datetime.fromtimestamp(int(val) / 1000.0, tz=timezone.utc).astimezone()
    return datetime.now().astimezone()


def format_date(val: Any) -> str:
    dt = _to_datetime(val)
    return f"{dt.day} {MONTHS_ID[dt.month]} {dt.year}"


def iso_date(val: Any) -> str:
    return _to_datetime(val).isoformat()


def split_list(value: str | None, sep: str) -> list[str]:
    if not value:
        return []
    return [s.strip() for s in value.split(sep) if s.strip()]


def rating_color(tone: str, v: float) -> str:
    score = (6.0 - v) if tone == "load" else v
    if score >= 3.75:
        return "bg-good"
    if score >= 2.75:
        return "bg-mid"
    return "bg-bad"


app = FastAPI(title="Review Matkul")

# Session (cookie bertanda tangan) menyimpan rencana semester dan jawaban kuis. SameSite=Lax mencegah situs lain
# memicu POST atas nama pengguna. Ganti SESSION_SECRET saat deploy.
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ.get("SESSION_SECRET", "dev-only-ganti-saat-deploy"),
    max_age=60 * 60 * 24 * 90,
    same_site="lax",
)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
templates.env.filters["format_date"] = format_date
templates.env.filters["iso_date"] = iso_date
templates.env.filters["split_list"] = split_list
templates.env.globals["program_label"] = program_label
templates.env.globals["load_level"] = load_level
templates.env.globals["rating_color"] = rating_color
templates.env.globals["PRODI"] = PRODI
templates.env.globals["COURSE_TYPES"] = COURSE_TYPES
templates.env.globals["SORTS"] = SORTS
templates.env.globals["SEMESTERS"] = SEMESTERS
templates.env.globals["TAGS"] = TAGS
app.include_router(build_router(templates))


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": exc.detail or "Terjadi kesalahan."}, status_code=exc.status_code)
    if exc.status_code == 404:
        return templates.TemplateResponse("404.html", {"request": request}, status_code=404)
    return templates.TemplateResponse("error.html", {"request": request}, status_code=exc.status_code)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": "Terjadi kesalahan di server."}, status_code=500)
    return templates.TemplateResponse("error.html", {"request": request}, status_code=500)


@app.get("/", response_class=HTMLResponse)
async def home_page(request: Request):
    filters = parse_filters(request.query_params)
    courses = list_courses(filters)
    return templates.TemplateResponse(
        "index.html",
        {
            "request": request,
            "filters": filters,
            "has_active": has_active_filters(filters),
            "courses": courses,
        },
    )


@app.get("/courses/{course_id}", response_class=HTMLResponse)
async def course_detail_page(request: Request, course_id: int):
    if course_id <= 0:
        return templates.TemplateResponse("404.html", {"request": request}, status_code=404)

    order = "membantu" if request.query_params.get("urut") == "membantu" else "terbaru"
    course = get_course(course_id, order)
    if not course:
        return templates.TemplateResponse("404.html", {"request": request}, status_code=404)

    summary = summarize(course["reviews"])
    topics = split_list(course["topics"], ";")


    breakdown_rows = [
        {"label": "Tingkat kesulitan", "hint": "Makin tinggi makin sulit", "value": summary.difficulty, "tone": "load"},
        {"label": "Beban tugas", "hint": "Makin tinggi makin berat", "value": summary.workload, "tone": "load"},
        {"label": "Kejelasan mengajar", "hint": "Makin tinggi makin jelas", "value": summary.teaching, "tone": "quality"},
        {"label": "Keadilan nilai", "hint": "Makin tinggi makin adil", "value": summary.grading, "tone": "quality"},
    ]

    return templates.TemplateResponse(
        "course_detail.html",
        {
            "request": request,
            "course": course,
            "summary": summary,
            "topics": topics,
            "top_tags": top_tags(course["reviews"]),
            "lecturer_rows": lecturer_breakdown(course["reviews"]),
            "in_plan": course_id in get_plan_ids(request.session),
            "order": order,
            "breakdown_rows": breakdown_rows,
            "semesters_taken": semester_taken_options(),
        },
    )


@app.post("/api/courses")
async def api_create_course(request: Request):
    if not rate_limit(f"course:{client_key(request)}", 5, 10 * 60 * 1000):
        return JSONResponse(
            {"error": "Terlalu banyak permintaan. Coba lagi dalam beberapa menit."},
            status_code=429,
        )

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"error": "Format permintaan tidak valid."}, status_code=400)

    cleaned, field_errors = validate_course_payload(body)
    if cleaned is None:
        return JSONResponse(
            {"error": "Periksa kembali isian form.", "fieldErrors": field_errors},
            status_code=422,
        )

    if cleaned["website"]:
        return JSONResponse({"error": "Permintaan ditolak."}, status_code=400)

    existing_id = find_course_by_code(cleaned["code"])
    if existing_id is not None:
        return JSONResponse(
            {
                "error": "Kode matkul ini sudah terdaftar.",
                "fieldErrors": {"code": ["Kode ini sudah terdaftar."]},
                "existingId": existing_id,
            },
            status_code=409,
        )

    try:
        new_id = create_course(cleaned)
        return JSONResponse({"ok": True, "id": new_id}, status_code=201)
    except sqlite3.IntegrityError:
        return JSONResponse({"error": "Kode matkul ini sudah terdaftar."}, status_code=409)
    except Exception:
        return JSONResponse({"error": "Terjadi kesalahan di server."}, status_code=500)


@app.post("/api/courses/{course_id}/reviews")
async def api_create_review(request: Request, course_id: int):
    if course_id <= 0:
        return JSONResponse({"error": "Matkul tidak ditemukan."}, status_code=404)

    if not rate_limit(f"review:{client_key(request)}", 8, 10 * 60 * 1000):
        return JSONResponse(
            {"error": "Terlalu banyak permintaan. Coba lagi dalam beberapa menit."},
            status_code=429,
        )

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"error": "Format permintaan tidak valid."}, status_code=400)

    cleaned, field_errors = validate_review_payload(body)
    if cleaned is None:
        return JSONResponse(
            {"error": "Periksa kembali isian form.", "fieldErrors": field_errors},
            status_code=422,
        )

    if cleaned["website"]:
        return JSONResponse({"error": "Permintaan ditolak."}, status_code=400)

    if get_course_basic(course_id) is None:
        return JSONResponse({"error": "Matkul tidak ditemukan."}, status_code=404)

    try:
        review_id = create_review(course_id, cleaned)
        return JSONResponse({"ok": True, "id": review_id}, status_code=201)
    except Exception:
        return JSONResponse({"error": "Terjadi kesalahan di server."}, status_code=500)


@app.post("/api/reviews/{review_id}/helpful")
async def api_toggle_helpful(request: Request, review_id: int):
    if review_id <= 0:
        return JSONResponse({"error": "Review tidak ditemukan."}, status_code=404)

    if not rate_limit(f"helpful:{client_key(request)}", 60, 10 * 60 * 1000):
        return JSONResponse(
            {"error": "Terlalu banyak permintaan. Coba lagi dalam beberapa menit."},
            status_code=429,
        )

    try:
        body = await request.json()
        action = body.get("action") if isinstance(body, dict) else None
    except Exception:
        return JSONResponse({"error": "Format permintaan tidak valid."}, status_code=400)

    if action not in ("add", "remove"):
        return JSONResponse({"error": "Aksi tidak dikenal."}, status_code=400)

    helpful_count = toggle_helpful(review_id, action)
    if helpful_count is None:
        return JSONResponse({"error": "Review tidak ditemukan."}, status_code=404)

    return JSONResponse({"helpful": helpful_count})
