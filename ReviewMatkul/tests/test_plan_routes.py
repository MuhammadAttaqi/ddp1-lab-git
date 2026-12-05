import re

from app import db
from helpers import course_id


def count_in_plan(html: str) -> int:
    return int(re.search(r"Pilihanmu \((\d+)\)", html).group(1))


def test_empty_planner_page(client):
    r = client.get("/rencana")
    assert r.status_code == 200
    assert count_in_plan(r.text) == 0
    assert "Belum ada matkul di rencanamu" in r.text


def test_toggle_adds_then_removes(client):
    cid = course_id("Dasar-Dasar Pemrograman 1")
    client.post(f"/rencana/toggle/{cid}")
    assert count_in_plan(client.get("/rencana").text) == 1
    client.post(f"/rencana/toggle/{cid}")
    assert count_in_plan(client.get("/rencana").text) == 0


def test_toggle_unknown_course_is_404(client):
    assert client.post("/rencana/toggle/999999").status_code == 404


def test_toggle_requires_post(client):
    assert client.get("/rencana/toggle/1").status_code == 405


def test_toggle_redirects_to_planner_by_default(client):
    r = client.post("/rencana/toggle/1", follow_redirects=False)
    assert r.status_code == 303
    assert r.headers["location"] == "/rencana"


def test_next_must_stay_on_this_site(client):
    for evil in ("https://evil.example/x", "//evil.example", "/\\evil.example"):
        r = client.post("/rencana/toggle/1", data={"next": evil}, follow_redirects=False)
        assert r.headers["location"] == "/rencana", evil


def test_local_next_is_respected(client):
    r = client.post("/rencana/toggle/1", data={"next": "/courses/1"}, follow_redirects=False)
    assert r.headers["location"] == "/courses/1"


def test_preset_adds_mandatory_courses_for_semester(client):
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "1"})
    html = client.get("/rencana").text
    assert count_in_plan(html) == 6
    assert "Kalkulus 1" in html and "Matematika Diskret 1" in html


def test_preset_does_not_duplicate(client):
    client.post("/rencana/toggle/1")
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "1"})
    assert count_in_plan(client.get("/rencana").text) == 6


def test_preset_ignores_bad_input(client):
    client.post("/rencana/isi", data={"prodi": "XX", "semester": "1"})
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "abc"})
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "99"})
    assert count_in_plan(client.get("/rencana").text) == 0


def test_clear(client):
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "1"})
    client.post("/rencana/kosongkan")
    assert count_in_plan(client.get("/rencana").text) == 0


def test_prerequisite_in_same_plan_shows_error(client):
    for name in ("Dasar-Dasar Pemrograman 1", "Dasar-Dasar Pemrograman 2"):
        client.post(f"/rencana/toggle/{course_id(name)}")
    html = client.get("/rencana").text
    assert "tidak bisa diambil di semester yang sama" in html


def test_prerequisite_outside_plan_is_only_a_note(client):
    client.post(f"/rencana/toggle/{course_id('Dasar-Dasar Pemrograman 2')}")
    html = client.get("/rencana").text
    assert "tidak bisa diambil di semester yang sama" not in html
    assert "Pastikan sudah kamu lulus" in html


def test_load_comes_from_reviews(client):
    client.post(f"/rencana/toggle/{course_id('Dasar-Dasar Pemrograman 1')}")
    html = client.get("/rencana").text
    assert "Beban gabungan" in html
    assert "Berat" in html or "Sedang" in html or "Santai" in html


def test_sks_limit_warning(client):
    for sem in range(1, 5):
        client.post("/rencana/isi", data={"prodi": "KA", "semester": str(sem)})
    html = client.get("/rencana").text
    assert "melewati batas umum" in html


def test_header_shows_plan_count(client):
    client.post("/rencana/isi", data={"prodi": "IK", "semester": "1"})
    assert re.search(r'bg-brand px-1\.5 text-xs font-bold text-brandink">6<', client.get("/").text)


def test_course_page_button_reflects_state(client):
    assert "Tambah ke rencana semester" in client.get("/courses/1").text
    client.post("/rencana/toggle/1")
    assert "Hapus dari rencana semester" in client.get("/courses/1").text


def test_deleted_courses_are_dropped_from_plan(client):
    cid = course_id("Robotika")
    client.post(f"/rencana/toggle/{cid}")
    conn = db.get_connection()
    conn.execute("DELETE FROM Course WHERE id = ?", (cid,))
    conn.commit()
    conn.close()
    r = client.get("/rencana")
    assert r.status_code == 200
    assert count_in_plan(r.text) == 0


def test_search_candidates(client):
    html = client.get("/rencana?q=robotika").text
    assert "Robotika" in html
    client.post(f"/rencana/toggle/{course_id('Robotika')}")
    after = client.get("/rencana?q=robotika").text
    assert "Tidak ada matkul lain yang cocok" in after  # sudah di rencana, tidak ditawarkan lagi


def test_plans_are_per_browser(client, db_path):
    from fastapi.testclient import TestClient
    from app.main import app

    client.post("/rencana/toggle/1")
    with TestClient(app) as other:
        assert count_in_plan(other.get("/rencana").text) == 0
