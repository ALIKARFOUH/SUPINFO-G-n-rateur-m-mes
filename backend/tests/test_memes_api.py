import io
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app


def _make_sample_png(width: int = 400, height: int = 300, color=(99, 102, 241)) -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (width, height), color)
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    test_db_path = tmp_path / "test_memes.db"
    test_uploads = tmp_path / "uploads"
    test_static = tmp_path / "static"

    monkeypatch.setattr(settings, "upload_dir", test_uploads)
    monkeypatch.setattr(settings, "static_dir", test_static)
    settings.ensure_directories()

    engine = create_engine(
        f"sqlite:///{test_db_path.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


def test_health_and_templates(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    tpl_res = client.get("/api/v1/templates")
    assert tpl_res.status_code == 200
    templates = tpl_res.json()
    assert len(templates) >= 6
    assert all("url" in t and "default_layers" in t for t in templates)


def test_create_list_search_like_download_delete_meme(client: TestClient):
    png_bytes = _make_sample_png(800, 600)
    orig_bytes = _make_sample_png(800, 600, color=(15, 23, 42))
    layers = [
        {"id": "l1", "text": "SUPINFO ADMISSION", "x": 0.5, "y": 0.1},
        {"id": "l2", "text": "100% RÉUSSI", "x": 0.5, "y": 0.9},
    ]

    create_res = client.post(
        "/api/v1/memes",
        files={
            "image": ("meme.png", png_bytes, "image/png"),
            "original_image": ("orig.png", orig_bytes, "image/png"),
        },
        data={
            "title": "Mon premier mème SUPINFO",
            "layers_json": json.dumps(layers),
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    meme_id = created["id"]
    assert created["width"] == 800
    assert created["height"] == 600
    assert created["original_url"] is not None
    assert len(created["layers"]) == 2

    # Verify files exist on disk (rendered PNG, WebP thumbnail, original PNG)
    assert (settings.memes_dir / f"{meme_id}.png").exists()
    assert (settings.thumbnails_dir / f"{meme_id}.webp").exists()
    assert (settings.originals_dir / f"{meme_id}_orig.png").exists()

    # Search by caption text
    search_res = client.get("/api/v1/memes", params={"q": "réussi"})
    assert search_res.status_code == 200
    assert search_res.json()["total"] == 1
    assert search_res.json()["items"][0]["id"] == meme_id

    # Like meme
    like_res = client.post(f"/api/v1/memes/{meme_id}/like")
    assert like_res.status_code == 200
    assert like_res.json()["likes"] == 1

    # Get single meme
    get_res = client.get(f"/api/v1/memes/{meme_id}")
    assert get_res.status_code == 200
    assert get_res.json()["likes"] == 1

    # Download meme
    dl_res = client.get(f"/api/v1/memes/{meme_id}/download")
    assert dl_res.status_code == 200
    assert dl_res.headers["content-type"] == "image/png"
    assert "attachment;" in dl_res.headers["content-disposition"]

    # Delete meme and ensure assets are cleaned up
    del_res = client.delete(f"/api/v1/memes/{meme_id}")
    assert del_res.status_code == 204
    assert not (settings.memes_dir / f"{meme_id}.png").exists()
    assert not (settings.thumbnails_dir / f"{meme_id}.webp").exists()
    assert not (settings.originals_dir / f"{meme_id}_orig.png").exists()

    # Confirm 404 after deletion
    assert client.get(f"/api/v1/memes/{meme_id}").status_code == 404


def test_reject_invalid_image_upload(client: TestClient):
    res = client.post(
        "/api/v1/memes",
        files={"image": ("fake.png", b"not-a-real-image-payload", "image/png")},
        data={"title": "Invalid"},
    )
    assert res.status_code == 400
    assert "not a valid" in res.json()["detail"].lower()
