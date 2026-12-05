"""Fungsi bantu untuk tes."""
from app import db


def course_id(name: str) -> int:
    conn = db.get_connection()
    try:
        return int(conn.execute("SELECT id FROM Course WHERE name = ?", (name,)).fetchone()["id"])
    finally:
        conn.close()
