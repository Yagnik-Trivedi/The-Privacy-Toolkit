import io, json, time
from pathlib import Path
import numpy as np
import pytest
from PIL import Image

import utils
import server


def png(w=200, h=150, seed=0):
    rng = np.random.default_rng(seed)
    img = Image.fromarray(rng.integers(0, 255, (h, w, 3), dtype=np.uint8), "RGB")
    buf = io.BytesIO(); img.save(buf, "PNG"); buf.seek(0)
    return buf


def roundtrip(msg, pw_enc, pw_dec):
    img, _ = utils.stega_encode(png(), msg, pw_enc)
    buf = io.BytesIO(); img.save(buf, "PNG"); buf.seek(0)
    return utils.stega_decode(buf, pw_dec)


def test_crypto_roundtrip_and_tamper():
    blob = utils.encrypt_bytes(b"hello", "pw")
    assert utils.decrypt_bytes(blob, "pw") == b"hello"
    assert utils.decrypt_bytes(blob, "wrong") is None
    tampered = blob[:-1] + bytes([blob[-1] ^ 1])
    assert utils.decrypt_bytes(tampered, "pw") is None


def test_stega_roundtrip_unicode():
    msg, status = roundtrip("meet at 7 — नमस्ते 🔐", "s3cret", "s3cret")
    assert msg == "meet at 7 — नमस्ते 🔐", status


def test_stega_wrong_password():
    msg, status = roundtrip("hi", "a", "b")
    assert msg is None and "password" in status.lower()


PICTURES = Path(__file__).parents[2] / "frontend" / "tests" / "pictures"


@pytest.mark.parametrize("made_by", ["old", "new"])
def test_reads_pictures_of_the_old_version_and_of_the_browser(made_by):
    for p in json.loads((PICTURES / "pictures.json").read_text(encoding="utf-8"))[made_by]:
        assert utils.stega_decode(PICTURES / p["file"], p["password"])[0] == p["message"], p["file"]


def test_decode_plain_photo_is_fast_and_clean():
    big = png(3000, 2000, seed=1)  # 6 MP of noise: random length header
    t = time.time()
    msg, status = utils.stega_decode(big, "x")
    assert msg is None and "no secret message" in status.lower()
    assert time.time() - t < 2.0


@pytest.fixture
def client():
    server.app.config["TESTING"] = True
    server.limiter.enabled = False
    return server.app.test_client()


def test_note_read_once(client):
    r = client.post("/api/create-note", json={"content": "secret"})
    assert r.status_code == 201
    nid = r.get_json()["note_id"]
    assert r.get_json()["expires_at"] > time.time()
    assert client.get(f"/api/get-note/{nid}").get_json()["content"] == "secret"
    assert client.get(f"/api/get-note/{nid}").status_code == 404


def test_note_expiry(client, monkeypatch):
    r = client.post("/api/create-note", json={"content": "x", "expires_in": 3600})
    nid = r.get_json()["note_id"]
    real = time.time
    monkeypatch.setattr(server.time, "time", lambda: real() + 7200)
    assert client.get(f"/api/get-note/{nid}").status_code == 404


def test_note_limits(client):
    assert client.post("/api/create-note", json={}).status_code == 400
    assert client.post("/api/create-note", json={"content": "a" * 20000}).status_code == 400


def test_image_routes_need_auth(client):
    for path in ["/api/stega-encode", "/api/stega-decode"]:
        assert client.post(path).status_code == 401


def test_starts_without_a_key_and_still_refuses_a_false_sign_in(monkeypatch):
    import firebase_admin
    from firebase_admin import auth
    app = firebase_admin.App("no-key", server.NoKey(), {"projectId": "example"})
    monkeypatch.setitem(firebase_admin._apps, "no-key", app)
    with pytest.raises(auth.InvalidIdTokenError):
        auth.verify_id_token("not.a.token", app=app)
