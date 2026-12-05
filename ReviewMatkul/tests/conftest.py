"""Fixture bersama. Tes route memakai SALINAN database asli (data/dev.db), jadi dev.db tidak pernah berubah."""
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db, rate_limit

REAL_DB = Path(__file__).resolve().parent.parent / "data" / "dev.db"


@pytest.fixture
def db_path(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    shutil.copy(REAL_DB, path)
    monkeypatch.setattr(db, "DB_PATH", path)
    return path


@pytest.fixture
def client(db_path):
    rate_limit._hits.clear()
    from app.main import app

    with TestClient(app) as c:
        yield c

