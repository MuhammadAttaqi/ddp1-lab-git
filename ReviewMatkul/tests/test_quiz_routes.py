import re

from app import recommender as R
from app.queries import list_elective_candidates

TRAIT = {**{q.id: q.trait for q in R.QUESTIONS}, "load": "load"}
AI = {"data": 4, "math": 4, "coding": 4, "sistem": 1, "bisnis": 0, "orang": 1}
BUSINESS = {"bisnis": 4, "orang": 4, "math": 1, "sistem": 1, "data": 2, "coding": 2}
SYSTEMS = {"sistem": 4, "coding": 4, "math": 3, "data": 2, "bisnis": 0, "orang": 1}
KA_ELECTIVES = {
    "Analitika Data Sosial", "Basis Data Kecerdasan Artifisial", "Bioinformatika", "Graf Pengetahuan",
    "Kecerdasan Artifisial Tepi", "Pemelajaran Mesin Klasik", "Pemelajaran Penguatan", "Pemrograman Logika",
    "Pemrosesan Bahasa Lisan", "Penambangan Data", "Peramalan Kuantitatif", "Robotika", "Pemelajaran Mesin Graf",
    "Temu-Balik Informasi", "Visualisasi Data dan Informasi",
}


def current_qid(client):
    r = client.get("/rekomendasi/tanya", follow_redirects=False)
    if r.status_code == 303:
        return None
    return re.search(r'name="qid" value="(\w+)"', r.text).group(1)


def play(client, persona, load=2):
    client.post("/rekomendasi/mulai")
    n = 0
    while (qid := current_qid(client)) is not None:
        level = load if qid == "load" else persona.get(TRAIT[qid], 2)
        client.post("/rekomendasi/tanya", data={"qid": qid, "answer": str(level)})
        n += 1
        assert n <= 20
    return n


def result_page(client, persona, load=2):
    play(client, persona, load)
    r = client.get("/rekomendasi/hasil")
    assert r.status_code == 200
    return r.text


def test_intro_page(client):
    r = client.get("/rekomendasi")
    assert r.status_code == 200
    assert "Mulai kuis" in r.text
    assert "Lanjutkan" not in r.text


def test_start_requires_post_and_redirects(client):
    assert client.get("/rekomendasi/mulai").status_code == 405
    r = client.post("/rekomendasi/mulai", follow_redirects=False)
    assert (r.status_code, r.headers["location"]) == (303, "/rekomendasi/tanya")


def test_first_question_is_the_most_informative_one(client):
    client.post("/rekomendasi/mulai")
    assert current_qid(client) == R.next_question([]).id


def test_answer_advances(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    client.post("/rekomendasi/tanya", data={"qid": first, "answer": "3"})
    assert current_qid(client) != first


def test_stale_or_wrong_question_id_is_ignored(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    other = next(q.id for q in R.QUESTIONS if q.id != first)
    client.post("/rekomendasi/tanya", data={"qid": other, "answer": "4"})
    assert current_qid(client) == first


def test_replaying_same_answer_counts_once(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    for _ in range(3):
        client.post("/rekomendasi/tanya", data={"qid": first, "answer": "4"})
    assert "Pertanyaan 2" in client.get("/rekomendasi/tanya").text


def test_invalid_answers_are_ignored(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    for bad in ("9", "-1", "abc", ""):
        client.post("/rekomendasi/tanya", data={"qid": first, "answer": bad})
    assert current_qid(client) == first


def test_skip_moves_on(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    client.post("/rekomendasi/tanya", data={"qid": first, "answer": "skip"})
    assert current_qid(client) != first


def test_leaning_appears_after_two_answers(client):
    client.post("/rekomendasi/mulai")
    assert "Jawab dua pertanyaan dulu" in client.get("/rekomendasi/tanya").text
    for _ in range(2):
        client.post("/rekomendasi/tanya", data={"qid": current_qid(client), "answer": "4"})
    assert "Jawab dua pertanyaan dulu" not in client.get("/rekomendasi/tanya").text


def test_back_undoes_last_answer(client):
    client.post("/rekomendasi/mulai")
    first = current_qid(client)
    client.post("/rekomendasi/tanya", data={"qid": first, "answer": "4"})
    client.post("/rekomendasi/kembali")
    assert current_qid(client) == first


def test_back_with_nothing_goes_to_intro(client):
    r = client.post("/rekomendasi/kembali", follow_redirects=False)
    assert r.headers["location"] == "/rekomendasi"


def test_result_redirects_until_finished(client):
    assert client.get("/rekomendasi/hasil", follow_redirects=False).headers["location"] == "/rekomendasi"
    client.post("/rekomendasi/mulai")
    client.post("/rekomendasi/tanya", data={"qid": current_qid(client), "answer": "3"})
    assert client.get("/rekomendasi/hasil", follow_redirects=False).headers["location"] == "/rekomendasi/tanya"


def test_continue_button_only_when_in_progress(client):
    client.post("/rekomendasi/mulai")
    assert "Lanjutkan" not in client.get("/rekomendasi").text
    client.post("/rekomendasi/tanya", data={"qid": current_qid(client), "answer": "3"})
    assert "Lanjutkan" in client.get("/rekomendasi").text


def test_last_question_is_the_load_question(client):
    n = play(client, {})
    assert n >= R.MIN_QUESTIONS + 1
    assert "Lihat matkul" in client.get("/rekomendasi/hasil").text


def test_ai_lover_gets_ka_with_ka_electives(client):
    html = result_page(client, AI)
    assert "paling cocok ke Kecerdasan Artifisial" in html
    shown = set(re.findall(r'class="font-display text-lg font-bold[^"]*">([^<]+)</a>', html))
    assert len(shown & KA_ELECTIVES) >= 3
    assert "Pembelajaran Mesin" not in shown  # wajib di KA, tidak perlu direkomendasikan sebagai pilihan


def test_business_lover_gets_si_and_data_gap_warning(client):
    html = result_page(client, BUSINESS)
    assert "paling cocok ke Sistem Informasi" in html
    assert "masih sedikit" in html  # data matkul pilihan SI di database memang hanya satu


def test_systems_lover_gets_ik(client):
    assert "paling cocok ke Ilmu Komputer" in result_page(client, SYSTEMS)


def test_at_most_five_electives(client):
    html = result_page(client, AI)
    assert len(re.findall(r"Tambah ke rencana semester|Hapus dari rencana semester", html)) <= 5


def test_review_stats_not_inflated_by_multiple_programs(client):
    # Pembelajaran Mesin punya dua baris program (IK pilihan, KA wajib) dan dua review.
    ml = next(c for c in list_elective_candidates() if c["name"] == "Pembelajaran Mesin")
    assert ml["summary"].count == 2


def test_all_max_answers_show_pattern_note(client):
    html = result_page(client, {t: 4 for t in R.TRAITS})
    assert "kurang bisa membedakan" in html


def test_skipping_everything_still_renders(client):
    client.post("/rekomendasi/mulai")
    while (qid := current_qid(client)) is not None:
        client.post("/rekomendasi/tanya", data={"qid": qid, "answer": "skip"})
    r = client.get("/rekomendasi/hasil")
    assert r.status_code == 200
    assert "masih tipis" in r.text


def test_add_recommended_course_to_planner(client):
    html = result_page(client, AI)
    cid = int(re.search(r'action="/rencana/toggle/(\d+)"', html).group(1))
    r = client.post(f"/rencana/toggle/{cid}", data={"next": "/rekomendasi/hasil"}, follow_redirects=False)
    assert r.headers["location"] == "/rekomendasi/hasil"
    assert "Hapus dari rencana semester" in client.get("/rekomendasi/hasil").text


def test_restart_clears_answers(client):
    play(client, AI)
    client.post("/rekomendasi/mulai")
    assert client.get("/rekomendasi/hasil", follow_redirects=False).headers["location"] == "/rekomendasi"


def test_quiz_state_is_per_browser(client):
    from fastapi.testclient import TestClient
    from app.main import app

    play(client, AI)
    with TestClient(app) as other:
        assert other.get("/rekomendasi/hasil", follow_redirects=False).headers["location"] == "/rekomendasi"
