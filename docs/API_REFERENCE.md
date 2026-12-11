# Backend API Reference

Base URL (local): `http://localhost:8000`
Interactive OpenAPI Docs: `http://localhost:8000/docs`

## Authentication
Protected endpoints require `Authorization: Bearer <access_token>`.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Returns DB connectivity, ML model readiness, and integration config status. |
| `POST` | `/api/auth/register` | Public | Registers a farmer account, hashes password with bcrypt, returns JWT + user. |
| `POST` | `/api/auth/login` | Public | Validates email & password, returns JWT + user. |
| `GET` | `/api/auth/me` | Bearer | Returns the authenticated user's profile. |
| `PUT` | `/api/auth/profile` | Bearer | Updates full name, location, farm size, and primary crops. |
| `POST` | `/api/disease/predict` | Bearer | Accepts multipart `file` (JPG/JPEG/PNG), checks image quality, runs MobileNetV2, stores `Disease_Reports`. |
| `GET` | `/api/disease/reports` | Bearer | Lists recent plant disease reports for the current user. |
| `POST` | `/api/crop/recommend` | Bearer | Validates N, P, K, pH, temperature, humidity, rainfall; runs Random Forest; stores `Crop_Recommendations`. |
| `GET` | `/api/weather?location=...` | Bearer | Queries live weather + 5-day forecast + farming advisories; stores `Weather_Reports`. |
| `POST` | `/api/chat` | Bearer | Runs TF-IDF RAG retrieval + configured LLM API; stores `Chat_History`. |
| `GET` | `/api/dashboard` | Bearer | Aggregates real DB metrics, disease/crop breakdowns, recent activities, and insights. |
| `GET` | `/api/history` | Bearer | Returns user's disease reports, crop plans, weather logs, and chat history. |
