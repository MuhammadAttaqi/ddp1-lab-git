"""Halaman Rencana Semester dan Kuis Rekomendasi. Logika inti ada di planner.py dan recommender.py."""
from __future__ import annotations

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, RedirectResponse

from . import planner as plan
from . import recommender as R
from .constants import PRODI, SEMESTERS
from .queries import (
    course_exists,
    get_plan_items,
    list_elective_candidates,
    mandatory_course_ids,
    search_plan_candidates,
)
from .stats import load_level

QUIZ_KEY = "quiz"
PRODI_LABEL = {p["value"]: p["label"] for p in PRODI}


def _redirect(url: str) -> RedirectResponse:
    return RedirectResponse(url, status_code=303)  # 303: setelah POST, browser memuat tujuan dengan GET


def _safe_next(target: str | None, default: str) -> str:
    """Hanya izinkan alamat di situs ini, supaya parameter `next` tidak bisa dipakai untuk mengalihkan ke situs lain."""
    if target and target.startswith("/") and not target.startswith("//") and "\\" not in target:
        return target
    return default


def load_answers(session) -> R.Answers:
    """Baca jawaban dari session dan buang yang tidak valid, karena isi cookie bisa usang atau diubah."""
    out: R.Answers = []
    seen = set()
    raw = session.get(QUIZ_KEY, [])
    for item in raw if isinstance(raw, list) else []:
        try:
            qid, level = item
        except (TypeError, ValueError):
            continue
        if qid not in R.ALL_QUESTIONS or qid in seen:
            continue
        if level is not None and (not isinstance(level, int) or isinstance(level, bool) or not 0 <= level < R.LEVELS):
            continue
        seen.add(qid)
        out.append((qid, level))
    return out


def save_answers(session, answers: R.Answers) -> None:
    session[QUIZ_KEY] = [[qid, level] for qid, level in answers]


def display_pct(p: float) -> int:
    return min(99, max(1, round(p * 100)))


def leaning(answers: R.Answers) -> list[dict]:
    post = R.posterior(answers)
    return [
        {"prodi": p, "name": R.PRODI_NAMES[p], "pct": display_pct(v)}
        for p, v in sorted(post.items(), key=lambda kv: -kv[1])
    ]


def build_router(templates) -> APIRouter:
    router = APIRouter()

    # ------------------------------------------------------------ rencana semester
    @router.get("/rencana", response_class=HTMLResponse)
    async def planner_page(request: Request):
        ids = plan.get_plan_ids(request.session)
        items = get_plan_items(ids)
        # Bersihkan id yang sudah tidak ada di database.
        if len(items) != len(ids):
            request.session[plan.SESSION_KEY] = [i.id for i in items]
        q = (request.query_params.get("q") or "").strip()[:80]
        return templates.TemplateResponse(
            "planner.html",
            {
                "request": request,
                "items": items,
                "summary": plan.analyze(items),
                "q": q,
                "candidates": search_plan_candidates(q, [i.id for i in items]),
                "semesters": SEMESTERS,
                "max_sks": plan.MAX_SKS,
            },
        )

    @router.post("/rencana/toggle/{course_id}")
    async def planner_toggle(request: Request, course_id: int):
        if not course_exists(course_id):
            return templates.TemplateResponse("404.html", {"request": request}, status_code=404)
        form = await request.form()
        plan.toggle(request.session, course_id)
        return _redirect(_safe_next(form.get("next"), "/rencana"))

    @router.post("/rencana/isi")
    async def planner_preset(request: Request):
        form = await request.form()
        prodi = form.get("prodi")
        try:
            semester = int(form.get("semester", ""))
        except ValueError:
            return _redirect("/rencana")
        if prodi in PRODI_LABEL and semester in SEMESTERS:
            plan.add_many(request.session, mandatory_course_ids(prodi, semester))
        return _redirect("/rencana")

    @router.post("/rencana/kosongkan")
    async def planner_clear(request: Request):
        plan.clear(request.session)
        return _redirect("/rencana")

    # ------------------------------------------------------------ kuis rekomendasi
    @router.get("/rekomendasi", response_class=HTMLResponse)
    async def quiz_intro(request: Request):
        answers = load_answers(request.session)
        phase = R.phase(answers)
        return templates.TemplateResponse(
            "quiz_intro.html",
            {
                "request": request,
                "in_progress": bool(answers) and phase != "done",
                "has_result": phase == "done",
            },
        )

    @router.post("/rekomendasi/mulai")
    async def quiz_start(request: Request):
        save_answers(request.session, [])
        return _redirect("/rekomendasi/tanya")

    @router.get("/rekomendasi/tanya", response_class=HTMLResponse)
    async def quiz_question_page(request: Request):
        answers = load_answers(request.session)
        question = R.current_question(answers)
        if question is None:
            return _redirect("/rekomendasi/hasil")
        answered = sum(1 for _, lv in answers if lv is not None)
        total = R.MAX_QUESTIONS + 1
        return templates.TemplateResponse(
            "quiz_question.html",
            {
                "request": request,
                "question": question,
                "labels": list(enumerate(R.ANSWER_LABELS)),
                "number": len(answers) + 1,
                "total": total,
                "progress": round(len(answers) / total * 100),
                "leaning": leaning(answers) if answered >= 2 else None,
                "can_go_back": bool(answers),
                "is_last": question.id == "load",
            },
        )

    @router.post("/rekomendasi/tanya")
    async def quiz_answer(request: Request):
        answers = load_answers(request.session)
        question = R.current_question(answers)
        if question is None:
            return _redirect("/rekomendasi/hasil")
        form = await request.form()
        # Abaikan jawaban untuk pertanyaan yang bukan lagi pertanyaan aktif (tab ganda, tombol back browser).
        if form.get("qid") == question.id:
            raw = str(form.get("answer", ""))
            level = None
            if raw.isdigit() and 0 <= int(raw) < R.LEVELS:
                level = int(raw)
            elif raw != "skip":
                return _redirect("/rekomendasi/tanya")
            answers.append((question.id, level))
            save_answers(request.session, answers)
        return _redirect("/rekomendasi/tanya")

    @router.post("/rekomendasi/kembali")
    async def quiz_back(request: Request):
        answers = load_answers(request.session)
        if answers:
            answers.pop()
            save_answers(request.session, answers)
        return _redirect("/rekomendasi/tanya" if answers else "/rekomendasi")

    @router.get("/rekomendasi/hasil", response_class=HTMLResponse)
    async def quiz_result(request: Request):
        answers = load_answers(request.session)
        if R.phase(answers) != "done":
            return _redirect("/rekomendasi/tanya" if answers else "/rekomendasi")

        post = R.posterior(answers)
        ranking = sorted(post.items(), key=lambda kv: -kv[1])
        (top, top_p), (second, second_p) = ranking[0], ranking[1]

        pool = {}
        for c in list_elective_candidates():
            s = c["summary"]
            pool[c["id"]] = (
                c,
                R.Candidate(
                    key=c["id"],
                    traits=R.infer_course_traits(c["name"], c["topics"], c["description"]),
                    level=load_level(s.load),
                    prodi_pilihan=frozenset(p["prodi"] for p in c["programs"] if p["type"] == "PILIHAN"),
                    prodi_wajib=frozenset(p["prodi"] for p in c["programs"] if p["type"] == "WAJIB"),
                ),
            )
        ranked = R.rank_electives(
            R.user_vector(answers), R.load_preference(answers), top, [cand for _, cand in pool.values()]
        )
        in_plan = set(plan.get_plan_ids(request.session))
        electives = []
        for r in ranked:
            course, cand = pool[r.key]
            electives.append(
                {
                    "course": course,
                    "summary": course["summary"],
                    "reasons": r.reasons,
                    "prodi_pilihan": sorted(cand.prodi_pilihan),
                    "in_plan": course["id"] in in_plan,
                    "in_top_prodi": top in cand.prodi_pilihan,
                }
            )
        return templates.TemplateResponse(
            "quiz_result.html",
            {
                "request": request,
                "top": top,
                "top_name": R.PRODI_NAMES[top],
                "top_pct": display_pct(top_p),
                "bars": leaning(answers),
                "reasons": R.explain(answers, top),
                "weak": top_p < 0.5,
                "close": top_p - second_p < 0.15 and top_p >= 0.35,
                "second_name": R.PRODI_NAMES[second],
                "pattern_note": R.answer_pattern_note(answers),
                "electives": electives,
                "few_in_prodi": sum(1 for e in electives if e["in_top_prodi"]) < 3,
                "skipped_load": R.load_preference(answers) is None,
            },
        )

    return router
