from __future__ import annotations

import re
import sqlite3
import time
from typing import Any, Optional

from .db import get_connection
from .filters import Filters
from .stats import summarize, weighted_rating


def list_courses(f: Filters) -> list[dict[str, Any]]:
    conn = get_connection()
    try:
        where_clauses: list[str] = []
        params: list[Any] = []

        if f.q:
            like_q = f"%{f.q}%"
            where_clauses.append(
                """(
                    c.name LIKE ? COLLATE NOCASE
                    OR c.code LIKE ? COLLATE NOCASE
                    OR c.topics LIKE ? COLLATE NOCASE
                    OR EXISTS (
                        SELECT 1 FROM _CourseToLecturer cl
                        JOIN Lecturer l ON l.id = cl.B
                        WHERE cl.A = c.id AND l.name LIKE ? COLLATE NOCASE
                    )
                )"""
            )
            params.extend([like_q, like_q, like_q, like_q])

        prog_conds: list[str] = ["cp.courseId = c.id"]
        if f.prodi:
            prog_conds.append("cp.prodi = ?")
            params.append(f.prodi)
        if f.type:
            prog_conds.append("cp.type = ?")
            params.append(f.type)
        if f.semester is not None:
            prog_conds.append("cp.semester = ?")
            params.append(f.semester)

        if len(prog_conds) > 1:
            where_clauses.append(f"EXISTS (SELECT 1 FROM CourseProgram cp WHERE {' AND '.join(prog_conds)})")

        sql = "SELECT c.id, c.code, c.name, c.sks, c.verified FROM Course c"
        if where_clauses:
            sql += " WHERE " + " AND ".join(where_clauses)

        courses = [dict(r) for r in conn.execute(sql, params).fetchall()]
        if not courses:
            return []

        course_ids = [c["id"] for c in courses]
        placeholders = ",".join("?" for _ in course_ids)

        prog_rows = conn.execute(
            f"""
            SELECT courseId, prodi, type, semester
            FROM CourseProgram
            WHERE courseId IN ({placeholders})
            ORDER BY prodi ASC
            """,
            course_ids,
        ).fetchall()
        progs_by_course: dict[int, list[dict[str, Any]]] = {cid: [] for cid in course_ids}
        for pr in prog_rows:
            progs_by_course[pr["courseId"]].append(
                {"prodi": pr["prodi"], "type": pr["type"], "semester": pr["semester"]}
            )

        rev_rows = conn.execute(
            f"""
            SELECT courseId, overall, difficulty, workload, teaching, grading
            FROM Review
            WHERE courseId IN ({placeholders})
            """,
            course_ids,
        ).fetchall()
        revs_by_course: dict[int, list[dict[str, Any]]] = {cid: [] for cid in course_ids}
        for rr in rev_rows:
            revs_by_course[rr["courseId"]].append(dict(rr))

        items: list[dict[str, Any]] = []
        for c in courses:
            cid = c["id"]
            c["verified"] = bool(c["verified"])
            c["programs"] = progs_by_course[cid]
            c["summary"] = summarize(revs_by_course[cid])
            items.append(c)

        if f.sort == "reviews":
            items.sort(key=lambda x: (-x["summary"].count, x["name"].lower()))
        elif f.sort == "chill":
            items.sort(
                key=lambda x: (
                    x["summary"].load is None,
                    x["summary"].load if x["summary"].load is not None else 0.0,
                    -x["summary"].count,
                    x["name"].lower(),
                )
            )
        else:
            # Peringkat tertimbang: satu review bintang 5 tidak boleh mengalahkan puluhan review bagus.
            mean_row = conn.execute("SELECT AVG(overall) AS m FROM Review").fetchone()
            prior = float(mean_row["m"]) if mean_row and mean_row["m"] is not None else 3.0
            for x in items:
                x["score"] = weighted_rating(x["summary"].overall, x["summary"].count, prior)
            items.sort(
                key=lambda x: (
                    x["score"] is None,
                    -(x["score"] if x["score"] is not None else 0.0),
                    -x["summary"].count,
                    x["name"].lower(),
                )
            )

        return items
    finally:
        conn.close()


def get_course_basic(course_id: int) -> Optional[dict[str, Any]]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, code, name FROM Course WHERE id = ?", (course_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_course(course_id: int, order: str = "terbaru") -> Optional[dict[str, Any]]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT id, code, name, sks, description, topics, verified, createdAt FROM Course WHERE id = ?",
            (course_id,),
        ).fetchone()
        if not row:
            return None

        course = dict(row)
        course["verified"] = bool(course["verified"])

        course["programs"] = [
            dict(r)
            for r in conn.execute(
                "SELECT id, prodi, type, semester FROM CourseProgram WHERE courseId = ? ORDER BY prodi ASC",
                (course_id,),
            ).fetchall()
        ]

        course["prerequisites"] = [
            dict(r)
            for r in conn.execute(
                """
                SELECT c.id, c.code, c.name
                FROM Course c
                JOIN _CoursePrereq cp ON c.id = cp.B
                WHERE cp.A = ?
                ORDER BY c.name ASC
                """,
                (course_id,),
            ).fetchall()
        ]

        course["requiredFor"] = [
            dict(r)
            for r in conn.execute(
                """
                SELECT c.id, c.code, c.name
                FROM Course c
                JOIN _CoursePrereq cp ON c.id = cp.A
                WHERE cp.B = ?
                ORDER BY c.name ASC
                """,
                (course_id,),
            ).fetchall()
        ]

        course["lecturers"] = [
            dict(r)
            for r in conn.execute(
                """
                SELECT l.id, l.name
                FROM Lecturer l
                JOIN _CourseToLecturer cl ON l.id = cl.B
                WHERE cl.A = ?
                ORDER BY l.name ASC
                """,
                (course_id,),
            ).fetchall()
        ]

        order_sql = "r.helpful DESC, r.createdAt DESC" if order == "membantu" else "r.createdAt DESC"
        rev_rows = conn.execute(
            f"""
            SELECT r.id, r.courseId, r.lecturerId, r.authorName, r.overall, r.difficulty,
                   r.workload, r.teaching, r.grading, r.semesterTaken, r.tags, r.body,
                   r.helpful, r.createdAt, l.name AS lecturerName
            FROM Review r
            LEFT JOIN Lecturer l ON l.id = r.lecturerId
            WHERE r.courseId = ?
            ORDER BY {order_sql}
            """,
            (course_id,),
        ).fetchall()

        reviews: list[dict[str, Any]] = []
        for rr in rev_rows:
            d = dict(rr)
            d["lecturer"] = {"name": d.pop("lecturerName")} if d["lecturerName"] else None
            reviews.append(d)
        course["reviews"] = reviews

        return course
    finally:
        conn.close()


def find_course_by_code(code: str) -> Optional[int]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT id FROM Course WHERE code = ?", (code,)).fetchone()
        return int(row["id"]) if row else None
    finally:
        conn.close()


def create_course(data: dict[str, Any]) -> int:
    conn = get_connection()
    try:
        now_ms = int(time.time() * 1000)
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO Course (code, name, sks, description, topics, verified, createdAt)
            VALUES (?, ?, ?, '', '', 0, ?)
            """,
            (data["code"], data["name"], data["sks"], now_ms),
        )
        course_id = cur.lastrowid
        semester = data["semester"] if data["type"] == "WAJIB" else None
        cur.execute(
            """
            INSERT INTO CourseProgram (courseId, prodi, type, semester)
            VALUES (?, ?, ?, ?)
            """,
            (course_id, data["prodi"], data["type"], semester),
        )
        conn.commit()
        return int(course_id)
    except sqlite3.IntegrityError:
        conn.rollback()
        raise
    finally:
        conn.close()


def create_review(course_id: int, data: dict[str, Any]) -> int:
    conn = get_connection()
    try:
        cur = conn.cursor()
        lecturer_id: Optional[int] = None
        raw_lect = data.get("lecturer")
        lecturer_name = re.sub(r"\s+", " ", raw_lect).strip() if raw_lect else ""

        if lecturer_name:
            found = cur.execute(
                "SELECT id, name FROM Lecturer WHERE LOWER(name) = LOWER(?)",
                (lecturer_name,),
            ).fetchone()
            if found:
                lecturer_id = int(found["id"])
            else:
                cur.execute("INSERT INTO Lecturer (name) VALUES (?)", (lecturer_name,))
                lecturer_id = int(cur.lastrowid)

            cur.execute(
                "INSERT OR IGNORE INTO _CourseToLecturer (A, B) VALUES (?, ?)",
                (course_id, lecturer_id),
            )

        now_ms = int(time.time() * 1000)
        tags_str = ",".join(data.get("tags") or [])
        cur.execute(
            """
            INSERT INTO Review (
                courseId, lecturerId, authorName, overall, difficulty, workload,
                teaching, grading, semesterTaken, tags, body, helpful, createdAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                course_id,
                lecturer_id,
                data.get("displayName"),
                data["overall"],
                data["difficulty"],
                data["workload"],
                data.get("teaching"),
                data.get("grading"),
                data["semesterTaken"],
                tags_str,
                data["body"],
                now_ms,
            ),
        )
        review_id = int(cur.lastrowid)
        conn.commit()
        return review_id
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def toggle_helpful(review_id: int, action: str) -> Optional[int]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, helpful FROM Review WHERE id = ?", (review_id,)).fetchone()
        if not row:
            return None
        if action == "add":
            conn.execute("UPDATE Review SET helpful = helpful + 1 WHERE id = ?", (review_id,))
        else:
            conn.execute("UPDATE Review SET helpful = helpful - 1 WHERE id = ? AND helpful > 0", (review_id,))
        conn.commit()
        updated = conn.execute("SELECT helpful FROM Review WHERE id = ?", (review_id,)).fetchone()
        return int(updated["helpful"]) if updated else 0
    finally:
        conn.close()


# ---------------------------------------------------------------- rencana semester dan kuis

def get_plan_items(ids: list[int]):
    """Matkul di rencana semester lengkap dengan beban rata-rata dari review dan prasyaratnya, urut sesuai `ids`."""
    from .planner import PlanItem, Prereq
    from .stats import summarize as _summarize

    if not ids:
        return []
    conn = get_connection()
    try:
        ph = ",".join("?" for _ in ids)
        rows = {r["id"]: dict(r) for r in conn.execute(f"SELECT id, code, name, sks FROM Course WHERE id IN ({ph})", ids)}
        loads: dict[int, Optional[float]] = {}
        revs: dict[int, list[dict]] = {cid: [] for cid in rows}
        for r in conn.execute(f"SELECT courseId, difficulty, workload, overall, teaching, grading FROM Review WHERE courseId IN ({ph})", ids):
            revs[r["courseId"]].append(dict(r))
        for cid, rs in revs.items():
            loads[cid] = _summarize(rs).load
        prereqs: dict[int, list] = {cid: [] for cid in rows}
        for r in conn.execute(
            f"""SELECT cp.A AS cid, c.id, c.code, c.name FROM _CoursePrereq cp
                JOIN Course c ON c.id = cp.B WHERE cp.A IN ({ph}) ORDER BY c.name""",
            ids,
        ):
            prereqs[r["cid"]].append(Prereq(r["id"], r["code"], r["name"]))
        return [
            PlanItem(
                id=cid, code=rows[cid]["code"], name=rows[cid]["name"], sks=rows[cid]["sks"],
                load=loads[cid], prereqs=tuple(prereqs[cid]),
            )
            for cid in ids
            if cid in rows
        ]
    finally:
        conn.close()


def search_plan_candidates(q: str, exclude: list[int], limit: int = 30) -> list[dict[str, Any]]:
    conn = get_connection()
    try:
        sql = "SELECT id, code, name, sks FROM Course"
        where, params = [], []
        if exclude:
            where.append(f"id NOT IN ({','.join('?' for _ in exclude)})")
            params.extend(exclude)
        if q:
            where.append("(name LIKE ? COLLATE NOCASE OR code LIKE ? COLLATE NOCASE)")
            params.extend([f"%{q}%", f"%{q}%"])
        if where:
            sql += " WHERE " + " AND ".join(where)
        sql += " ORDER BY name COLLATE NOCASE LIMIT ?"
        params.append(limit)
        return [dict(r) for r in conn.execute(sql, params)]
    finally:
        conn.close()


def mandatory_course_ids(prodi: str, semester: int) -> list[int]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """SELECT c.id FROM Course c JOIN CourseProgram cp ON cp.courseId = c.id
               WHERE cp.prodi = ? AND cp.type = 'WAJIB' AND cp.semester = ?
               ORDER BY c.name COLLATE NOCASE""",
            (prodi, semester),
        )
        return [int(r["id"]) for r in rows]
    finally:
        conn.close()


def course_exists(course_id: int) -> bool:
    conn = get_connection()
    try:
        return conn.execute("SELECT 1 FROM Course WHERE id = ?", (course_id,)).fetchone() is not None
    finally:
        conn.close()


def list_elective_candidates() -> list[dict[str, Any]]:
    """Semua matkul yang pilihan di setidaknya satu prodi, dengan program dan ringkasan review-nya."""
    conn = get_connection()
    try:
        courses = [
            dict(r)
            for r in conn.execute(
                """SELECT id, code, name, sks, description, topics FROM Course c
                   WHERE EXISTS (SELECT 1 FROM CourseProgram cp WHERE cp.courseId = c.id AND cp.type = 'PILIHAN')"""
            )
        ]
        if not courses:
            return []
        ids = [c["id"] for c in courses]
        ph = ",".join("?" for _ in ids)
        progs: dict[int, list[dict]] = {i: [] for i in ids}
        for r in conn.execute(f"SELECT courseId, prodi, type, semester FROM CourseProgram WHERE courseId IN ({ph})", ids):
            progs[r["courseId"]].append({"prodi": r["prodi"], "type": r["type"], "semester": r["semester"]})
        revs: dict[int, list[dict]] = {i: [] for i in ids}
        for r in conn.execute(
            f"SELECT courseId, overall, difficulty, workload, teaching, grading FROM Review WHERE courseId IN ({ph})", ids
        ):
            revs[r["courseId"]].append(dict(r))
        for c in courses:
            c["programs"] = progs[c["id"]]
            c["summary"] = summarize(revs[c["id"]])
        return courses
    finally:
        conn.close()
