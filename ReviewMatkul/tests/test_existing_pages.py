"""Menjaga halaman lama tetap jalan setelah penambahan fitur, dan menguji perubahan pada halaman itu."""
import re

from app import db
from helpers import course_id


def insert_reviews(course: str, overalls: list[int]):
    conn = db.get_connection()
    cid = course_id(course)
    for o in overalls:
        conn.execute(
            """INSERT INTO Review (courseId, overall, difficulty, workload, semesterTaken, tags, body, helpful, createdAt)
               VALUES (?, ?, 3, 3, 'Ganjil 2025/2026', '', 'Review contoh untuk pengujian aplikasi.', 0, 0)""",
            (cid, o),
        )
    conn.commit()
    conn.close()


def names_in_order(html: str) -> list[str]:
    return re.findall(r'<h3 class="mt-2 line-clamp-2[^"]*">([^<]+)</h3>', html)


def test_home_lists_all_courses(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "60 matkul ditemukan" in r.text


def test_search_by_lecturer_still_works(client):
    assert "Dasar-Dasar Pemrograman 1" in names_in_order(client.get("/?q=ayu").text)


def test_rating_sort_is_weighted(client):
    # Satu review bintang 5 tidak boleh mengalahkan sepuluh review rata-rata 4,8.
    insert_reviews("Bioinformatika", [5])
    insert_reviews("Penambangan Data", [5, 5, 5, 5, 4, 5, 5, 5, 5, 5])
    names = names_in_order(client.get("/").text)
    assert names.index("Penambangan Data") < names.index("Bioinformatika")


def test_unreviewed_courses_sort_last(client):
    html = client.get("/").text
    # DDP1 punya 3 review dan harus tampil sebelum kartu pertama yang belum punya review.
    assert html.index("dari 3 review") < html.index("Belum ada review")


def test_detail_shows_lecturer_comparison(client):
    html = client.get("/courses/1").text
    assert "Bandingkan dosen" in html
    assert "Bu Ayu" in html


def test_detail_without_named_lecturers_has_no_comparison(client):
    assert "Bandingkan dosen" not in client.get(f"/courses/{course_id('Robotika')}").text


def test_detail_404(client):
    assert client.get("/courses/999999").status_code == 404
    assert client.get("/courses/0").status_code == 404


def test_top_tags_still_shown(client):
    assert "Sering disebut" in client.get("/courses/1").text


def test_helpful_api_still_works(client):
    conn = db.get_connection()
    rid = conn.execute("SELECT id, helpful FROM Review LIMIT 1").fetchone()
    conn.close()
    r = client.post(f"/api/reviews/{rid['id']}/helpful", json={"action": "add"})
    assert r.status_code == 200
    assert r.json()["helpful"] == rid["helpful"] + 1


def test_nav_links_present(client):
    html = client.get("/").text
    assert 'href="/rekomendasi"' in html and 'href="/rencana"' in html
