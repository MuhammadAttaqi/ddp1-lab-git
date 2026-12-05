import pytest

from app import db
from app.importer import import_courses, main, parse_programs


def write(tmp_path, text):
    p = tmp_path / "m.csv"
    p.write_text(text, encoding="utf-8")
    return p


def row(code):
    conn = db.get_connection()
    try:
        c = conn.execute("SELECT * FROM Course WHERE code = ?", (code,)).fetchone()
        progs = conn.execute("SELECT prodi, type, semester FROM CourseProgram WHERE courseId = ?", (c["id"],)).fetchall() if c else []
        return c, [tuple(p) for p in progs]
    finally:
        conn.close()


def test_parse_programs():
    assert parse_programs("IK:3;SI:P") == [("IK", "WAJIB", 3), ("SI", "PILIHAN", None)]
    assert parse_programs("IK KKI:2") == [("IK KKI", "WAJIB", 2)]


@pytest.mark.parametrize("bad", ["", "ZZ:1", "IK:9", "IK:x", "IK"])
def test_parse_programs_errors(bad):
    with pytest.raises(ValueError):
        parse_programs(bad)


def test_creates_then_updates(db_path, tmp_path):
    res = import_courses(write(tmp_path, "code,name,sks,programs\nCSGE609991,Matkul Uji,3,IK:1;SI:P\n"))
    assert (res.created, res.updated, res.errors) == (1, 0, [])
    c, progs = row("CSGE609991")
    assert c["verified"] == 1
    assert sorted(progs) == [("IK", "WAJIB", 1), ("SI", "PILIHAN", None)]

    res = import_courses(write(tmp_path, "code,name,sks,programs\nCSGE609991,Matkul Uji Baru,4,KA:P\n"))
    assert (res.created, res.updated) == (0, 1)
    c, progs = row("CSGE609991")
    assert (c["name"], c["sks"]) == ("Matkul Uji Baru", 4)
    assert progs == [("KA", "PILIHAN", None)]


def test_dry_run_saves_nothing(db_path, tmp_path):
    res = import_courses(write(tmp_path, "code,name,sks,programs\nCSGE609992,Matkul Uji,3,IK:1\n"), dry_run=True)
    assert res.created == 1
    assert row("CSGE609992")[0] is None


def test_any_bad_row_saves_nothing(db_path, tmp_path):
    res = import_courses(write(tmp_path, "code,name,sks,programs\nCSGE609993,Bagus,3,IK:1\nBAD,Nama,3,IK:1\n"))
    assert len(res.errors) == 1 and "Baris 3" in res.errors[0]
    assert row("CSGE609993")[0] is None


def test_sample_file_is_valid(db_path):
    from pathlib import Path

    sample = Path(__file__).resolve().parent.parent / "data" / "contoh_matkul.csv"
    res = import_courses(sample)
    assert res.errors == [] and res.created == 2


def test_cli_exit_codes(db_path, tmp_path, capsys):
    assert main([str(write(tmp_path, "code,name,sks,programs\nCSGE609994,Uji,3,IK:1\n")), "--dry-run"]) == 0
    assert "Akan dibuat: 1" in capsys.readouterr().out
    assert main([str(write(tmp_path, "code,name,sks,programs\nX,Uji,3,IK:1\n"))]) == 1
    assert main([str(tmp_path / "tidak-ada.csv")]) == 2
