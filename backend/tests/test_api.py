"""End-to-end API integration tests using FastAPI TestClient and isolated SQLite DB."""

import os
from pathlib import Path
import tempfile
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base, get_db
from main import app

TEST_DB_FILE = Path(tempfile.gettempdir()) / "smart_agri_test.db"
if TEST_DB_FILE.exists():
    TEST_DB_FILE.unlink()

TEST_ENGINE = create_engine(
    f"sqlite:///{TEST_DB_FILE.as_posix()}",
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)
Base.metadata.create_all(bind=TEST_ENGINE)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


def _register_and_login(email: str = "testfarmer@example.com") -> str:
    reg_resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Farmer",
            "email": email,
            "password": "StrongPassword123",
            "location": "Pune",
            "farm_size_acres": 4.5,
            "primary_crops": "Tomato, Wheat",
        },
    )
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    assert "access_token" in data
    return data["access_token"]


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["database_connected"] is True
    assert body["models"]["crop_random_forest_ready"] is True
    assert body["models"]["plant_disease_mobilenetv2_ready"] is True


def test_protected_routes_require_auth():
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/history").status_code == 401


def test_full_farmer_workflow():
    token = _register_and_login("workflow_farmer@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Login verification
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "workflow_farmer@example.com", "password": "StrongPassword123"},
    )
    assert login_resp.status_code == 200

    # Profile update
    prof_resp = client.put(
        "/api/auth/profile",
        headers=headers,
        json={"location": "Nashik", "farm_size_acres": 6.0},
    )
    assert prof_resp.status_code == 200
    assert prof_resp.json()["location"] == "Nashik"

    # Crop recommendation
    crop_resp = client.post(
        "/api/crop/recommend",
        headers=headers,
        json={
            "nitrogen": 85,
            "phosphorus": 50,
            "potassium": 42,
            "ph": 6.5,
            "temperature": 24.0,
            "humidity": 80.0,
            "rainfall": 220.0,
        },
    )
    assert crop_resp.status_code == 200
    crop_body = crop_resp.json()
    assert crop_body["recommended_crop"]
    assert crop_body["agronomic_disclaimer"]

    # Invalid file upload rejection
    bad_upload = client.post(
        "/api/disease/predict",
        headers=headers,
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert bad_upload.status_code == 400

    # Valid leaf image upload
    leaf = np.zeros((224, 224, 3), dtype=np.uint8)
    leaf[:, :] = (45, 145, 55)  # BGR green leaf tone
    cv2.circle(leaf, (112, 112), 45, (30, 80, 120), -1)
    ok, enc = cv2.imencode(".png", leaf)
    assert ok
    disease_resp = client.post(
        "/api/disease/predict",
        headers=headers,
        files={"file": ("test_leaf.png", enc.tobytes(), "image/png")},
    )
    assert disease_resp.status_code == 200
    disease_body = disease_resp.json()
    assert disease_body["predicted_disease"]
    assert disease_body["diagnostic_disclaimer"]

    # Chatbot RAG query
    chat_resp = client.post(
        "/api/chat",
        headers=headers,
        json={"message": "How do I manage early blight on tomato leaves?"},
    )
    assert chat_resp.status_code == 200
    chat_body = chat_resp.json()
    assert len(chat_body["sources"]) >= 1
    assert chat_body["bot_response"]

    # Dashboard reflects exact DB counts
    dash_resp = client.get("/api/dashboard", headers=headers)
    assert dash_resp.status_code == 200
    dash = dash_resp.json()
    assert dash["total_disease_scans"] == 1
    assert dash["total_crop_recommendations"] == 1
    assert dash["total_chat_queries"] == 1

    # History endpoint returns persisted records
    hist_resp = client.get("/api/history", headers=headers)
    assert hist_resp.status_code == 200
    hist = hist_resp.json()
    assert len(hist["disease_reports"]) == 1
    assert len(hist["crop_recommendations"]) == 1
    assert len(hist["chat_history"]) == 1


def test_weather_handles_unavailable_gracefully():
    token = _register_and_login("weather_farmer@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # In sandboxed/offline mode, live weather returns available=False with honest error_message
    resp = client.get("/api/weather", params={"location": "Pune"}, headers=headers)
    assert resp.status_code == 200
    body = resp.json()
    assert "available" in body
    if not body["available"]:
        assert body["error_message"]
        assert body["temperature_c"] is None


def test_weather_http_status_error_messages_and_secret_redaction(caplog):
    import httpx
    from app.services.weather_service import _format_http_status_error, _redact_secrets

    assert (
        _redact_secrets("https://api.openweathermap.org/data/2.5/weather?q=Pune&appid=SECRET123")
        == "https://api.openweathermap.org/data/2.5/weather?q=Pune&appid=[REDACTED]"
    )

    req_owm = httpx.Request(
        "GET",
        "https://api.openweathermap.org/data/2.5/weather?q=Pune&appid=SUPER_SECRET_KEY",
    )
    resp_401 = httpx.Response(401, json={"cod": 401, "message": "Invalid API key."}, request=req_owm)
    err_401 = httpx.HTTPStatusError("401", request=req_owm, response=resp_401)
    msg_401 = _format_http_status_error("OpenWeatherMap", "Pune", err_401)
    assert "HTTP 401" in msg_401
    assert "SUPER_SECRET_KEY" not in msg_401
    assert "SUPER_SECRET_KEY" not in caplog.text

    req_om = httpx.Request("GET", "https://api.open-meteo.com/v1/forecast?latitude=18.5&longitude=73.8")
    resp_429 = httpx.Response(429, json={"reason": "Hourly API request limit exceeded."}, request=req_om)
    err_429 = httpx.HTTPStatusError("429", request=req_om, response=resp_429)
    msg_429 = _format_http_status_error("Open-Meteo", "Pune", err_429)
    assert "HTTP 429" in msg_429


def test_weather_cache_dedup_and_429_stale_fallback(monkeypatch):
    import asyncio
    import time
    import httpx
    from app.services import weather_service

    weather_service.clear_weather_cache()
    calls = {"geo": 0, "forecast": 0}
    mode = {"rate_limit": False}

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def get(self, url, params=None):
            req = httpx.Request("GET", url, params=params)
            if "geocoding-api.open-meteo.com" in url:
                calls["geo"] += 1
                return httpx.Response(
                    200,
                    json={
                        "results": [
                            {
                                "name": "Agra",
                                "admin1": "Uttar Pradesh",
                                "country": "India",
                                "latitude": 27.18,
                                "longitude": 78.02,
                            }
                        ]
                    },
                    request=req,
                )

            calls["forecast"] += 1
            if mode["rate_limit"]:
                return httpx.Response(
                    429,
                    headers={"Retry-After": "30"},
                    json={"reason": "Too many requests"},
                    request=req,
                )

            await asyncio.sleep(0.05)
            return httpx.Response(
                200,
                json={
                    "current": {
                        "temperature_2m": 24.5,
                        "relative_humidity_2m": 58,
                        "rain": 0.0,
                        "weather_code": 1,
                        "wind_speed_10m": 8.4,
                    },
                    "daily": {
                        "time": ["2026-12-17", "2026-12-18"],
                        "weather_code": [1, 2],
                        "temperature_2m_max": [26.0, 25.5],
                        "temperature_2m_min": [12.0, 11.5],
                        "precipitation_sum": [0.0, 0.0],
                        "relative_humidity_2m_mean": [55, 60],
                    },
                },
                request=req,
            )

    monkeypatch.setattr(weather_service.httpx, "AsyncClient", FakeAsyncClient)

    async def run_checks():
        # 1. Concurrent deduplication: 8 simultaneous requests for Agra variants -> 1 upstream call
        results = await asyncio.gather(
            weather_service.get_weather_for_location("Agra"),
            weather_service.get_weather_for_location("  agra  "),
            weather_service.get_weather_for_location("AGRA"),
            weather_service.get_weather_for_location("Agra"),
            weather_service.get_weather_for_location("agra "),
            weather_service.get_weather_for_location("Agra"),
            weather_service.get_weather_for_location("Agra"),
            weather_service.get_weather_for_location("agra"),
        )
        assert all(r["available"] is True for r in results)
        assert all(r["temperature_c"] == 24.5 for r in results)
        assert calls["geo"] == 1
        assert calls["forecast"] == 1

        # 2. Subsequent visit reuses fresh cache (0 additional upstream calls)
        cached_res = await weather_service.get_weather_for_location("Agra, Uttar Pradesh, India")
        assert cached_res["available"] is True
        assert cached_res["cached"] is True
        assert cached_res["is_stale"] is False
        assert calls["forecast"] == 1

        # 3. Expire fresh TTL to simulate stale cache + HTTP 429 rate limit
        with weather_service._state_lock:
            past = time.monotonic() - 1500
            for k, (_, payload) in list(weather_service._weather_cache.items()):
                weather_service._weather_cache[k] = (past, payload)
        mode["rate_limit"] = True

        stale_res = await weather_service.get_weather_for_location("Agra")
        assert stale_res["available"] is True
        assert stale_res["cached"] is True
        assert stale_res["is_stale"] is True
        assert stale_res["cooldown_active"] is True
        assert stale_res["retry_after_seconds"] == 30
        assert stale_res["cooldown_until"] is not None
        assert stale_res["last_successful_at"] is not None
        assert "cached" in (stale_res.get("notice") or "").lower()
        assert calls["forecast"] == 2  # Retry-After=30 entered cooldown immediately without retrying

        # 4. Subsequent call during cooldown does NOT touch Open-Meteo at all
        cooldown_res = await weather_service.get_weather_for_location("Agra")
        assert cooldown_res["available"] is True
        assert cooldown_res["is_stale"] is True
        assert cooldown_res["cooldown_active"] is True
        assert calls["forecast"] == 2

        # 5. Uncached city during cooldown returns honest error + cooldown metadata (never fabricated data)
        uncached_res = await weather_service.get_weather_for_location("Jaipur")
        assert uncached_res["available"] is False
        assert uncached_res.get("temperature_c") is None
        assert uncached_res["cooldown_active"] is True
        assert uncached_res["retry_after_seconds"] >= 1
        assert "cooldown active" in (uncached_res.get("error_message") or "").lower()
        assert calls["forecast"] == 2

        # 6. Simulate cooldown expiry + concurrent calls across multiple cities when 429 STILL persists:
        #    Half-open probe gate must allow only ONE controlled probe request, and on 429 re-arm cooldown.
        with weather_service._state_lock:
            weather_service._rate_limit_until["open_meteo"] = time.monotonic() - 1.0

        probe_results = await asyncio.gather(
            weather_service.get_weather_for_location("Agra"),
            weather_service.get_weather_for_location("Mathura"),
            weather_service.get_weather_for_location("Agra"),
        )
        # Only 1 extra forecast call (for Agra probe); Mathura waited and saw re-armed cooldown!
        assert calls["forecast"] == 3
        assert probe_results[0]["available"] is True
        assert probe_results[0]["is_stale"] is True
        assert probe_results[0]["cooldown_active"] is True
        assert probe_results[1]["available"] is False
        assert probe_results[1]["cooldown_active"] is True

        # 7. Simulate second cooldown expiry where Open-Meteo recovers (200 OK)
        with weather_service._state_lock:
            weather_service._rate_limit_until["open_meteo"] = time.monotonic() - 1.0
        mode["rate_limit"] = False

        recovered = await weather_service.get_weather_for_location("Agra")
        assert recovered["available"] is True
        assert recovered["cached"] is False
        assert recovered["is_stale"] is False
        assert recovered["cooldown_active"] is False
        assert recovered["last_successful_at"] is not None
        assert weather_service.get_cooldown_status("open_meteo")["consecutive_rate_limits"] == 0

    asyncio.run(run_checks())
    weather_service.clear_weather_cache()
