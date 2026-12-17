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
