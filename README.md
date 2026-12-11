# Smart Agriculture Assistant

An end-to-end, full-stack AI/ML web application that empowers farmers with **plant disease detection (MobileNetV2)**, **soil-based crop recommendation (Random Forest)**, **live weather advisories**, and a **RAG-grounded AI farming chatbot**, backed by FastAPI, React + Tailwind CSS, and MySQL (with SQLite local dev fallback).

---

## Features

1. **Plant Disease Detection (`MobileNetV2` Transfer Learning)**
   - Upload JPG, JPEG, or PNG leaf photos with strict MIME/extension/integrity checks.
   - Automatic OpenCV image quality inspection (blur, brightness, resolution, foliage presence).
   - Displays predicted condition, confidence score, top-3 class probabilities, uncertainty warnings on unclear/low-confidence images, next-step IPM guidance, and saved scan history.
2. **Crop Recommendation System (`RandomForestClassifier` + `Joblib`)**
   - Analyzes Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH, Temperature, Humidity, and Rainfall.
   - Returns top match, confidence score, top-3 alternatives, cultivation guidance, and an explicit agronomic disclaimer.
3. **Live Weather Information & Advisories**
   - Uses Open-Meteo (default, zero API key required) or OpenWeatherMap (`OPENWEATHER_API_KEY`).
   - Displays current temperature, humidity, rainfall, wind speed, 5-day forecast, and weather-driven farming advisories. Never fabricates live weather data if unavailable.
4. **AI Farming Chatbot (LLM API + RAG)**
   - TF-IDF cosine retrieval over curated agricultural guides in `datasets/knowledge_base/`.
   - Synthesizes farmer-friendly answers with Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`), or clearly displays retrieved excerpts + setup instructions if no LLM key is configured.
5. **Farmer Dashboard & Audit History**
   - Real-time analytics computed strictly from persisted database records (`Users`, `Disease_Reports`, `Crop_Recommendations`, `Weather_Reports`, `Chat_History`), visualized with Recharts.
6. **Authentication & Profile Management**
   - Secure bcrypt password hashing, JWT bearer auth, protected routes, and user-specific farm profile settings.

---

## Project Structure

```text
smart-agriculture-assistant/
├── frontend/                  # React.js + Vite + Tailwind CSS + Recharts + Axios
│   ├── src/
│   │   ├── components/        # AppLayout, ProtectedRoute, StatCard, AlertBanner, etc.
│   │   ├── pages/             # All 10 application pages
│   │   ├── services/          # Axios API client and endpoint wrappers
│   │   ├── hooks/             # AuthContext & ToastContext
│   │   └── assets/
│   └── vercel.json
├── backend/                   # Python + FastAPI + SQLAlchemy + ML Inference
│   ├── app/
│   │   ├── routes/            # auth, disease, crop, weather, chat, history, dashboard, health
│   │   ├── models/            # SQLAlchemy ORM models (Users, Disease_Reports, etc.)
│   │   ├── schemas/           # Pydantic request/response models
│   │   ├── services/          # Weather & RAG Chatbot services
│   │   ├── database/          # Connection, init_db, schema.sql (MySQL 8.0 DDL)
│   │   ├── ml/                # Training & inference modules for Random Forest & MobileNetV2
│   │   └── utils/             # Config, JWT/bcrypt security, OpenCV image validation
│   ├── tests/                 # Pytest ML & API integration tests
│   ├── main.py
│   └── requirements.txt
├── datasets/                  # Datasets + agricultural RAG knowledge base
├── trained_models/            # Saved .keras, .joblib, and real evaluation metrics JSONs
├── docs/                      # Architecture, ML Pipeline, API Reference, Deployment guides
├── .env.example
├── render.yaml
└── README.md
```

---

## Local Setup & Running

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
- **Database**: By default `.env.example` uses `sqlite:///./smart_agriculture_dev.db` so you can run locally immediately. To use MySQL, create the database with `backend/app/database/schema.sql` and set:
  ```env
  DATABASE_URL=mysql+pymysql://db_user:db_password@localhost:3306/smart_agriculture
  ```
- **Chatbot LLM (optional)**: Set `GEMINI_API_KEY` (or `LLM_PROVIDER=openai` + `OPENAI_API_KEY`) in `.env`. Without an LLM key, the chatbot still retrieves verified knowledge-base excerpts and informs the user how to enable live LLM synthesis.
- **Weather API**: Uses `WEATHER_PROVIDER=open_meteo` by default (free, no key needed). Optionally switch to `WEATHER_PROVIDER=openweather` and add `OPENWEATHER_API_KEY`.

### 2. Backend Setup & ML Training
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt

# (Optional) Regenerate synthetic dev datasets & retrain models:
python -m app.ml.generate_synthetic_datasets
python -m app.ml.train_crop_model
python -m app.ml.train_disease_model

# Run automated tests:
pytest -v

# Start FastAPI server:
uvicorn main:app --reload --port 8000
```
API docs will be live at `http://localhost:8000/docs`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Model Evaluation Summary (Development Datasets)
Evaluated strictly on held-out test splits (`trained_models/crop_model_metrics.json` & `trained_models/disease_model_metrics.json`):
- **Crop Recommendation (`RandomForestClassifier`)**: `96.14%` test accuracy, `0.9619` weighted F1-score across 440 test samples (10 crops).
- **Plant Disease Detection (`MobileNetV2` ImageNet transfer learning)**: `91.67%` test accuracy, `0.9158` weighted F1-score across 120 test images (6 classes).

> Note: These baseline metrics come from the synthetic development datasets included for reproducible offline/local testing. See [datasets/README.md](datasets/README.md) and [docs/ML_PIPELINE.md](docs/ML_PIPELINE.md) to train on Kaggle Crop Recommendation and PlantVillage datasets.

---

## Documentation
- [Architecture Overview](docs/ARCHITECTURE.md)
- [ML Pipeline & Metrics](docs/ML_PIPELINE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Cloud Deployment Guide (Vercel + Render + MySQL)](docs/DEPLOYMENT.md)
