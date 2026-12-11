# Deployment Guide

This application is structured for cloud deployment across **Vercel** (Frontend), **Render** (FastAPI Backend), and a managed **MySQL** provider (e.g., Aiven, Railway, PlanetScale, or AWS RDS).

## 1. MySQL Database Setup
1. Provision a MySQL 8.0 database instance (`smart_agriculture`).
2. Run `backend/app/database/schema.sql` against your database, or let FastAPI's startup `init_db()` create the tables automatically on first boot.
3. Construct your SQLAlchemy connection URI:
   ```text
   mysql+pymysql://<username>:<password>@<host>:<port>/smart_agriculture
   ```

## 2. Backend Deployment on Render
A `render.yaml` Blueprint is included at the repository root.
1. Push this repository to GitHub.
2. On [Render](https://render.com), create a **New Web Service** (or **Blueprint** using `render.yaml`):
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
3. Configure Environment Variables on Render:
   - `APP_ENV=production`
   - `DEBUG=false`
   - `DATABASE_URL=mysql+pymysql://...`
   - `JWT_SECRET_KEY=<strong-random-32+-char-secret>`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
   - `WEATHER_PROVIDER=open_meteo` (or `openweather` + `OPENWEATHER_API_KEY`)
   - `LLM_PROVIDER=gemini` (or `openai`)
   - `GEMINI_API_KEY=<your-gemini-key>` (or `OPENAI_API_KEY`)
   - `MODEL_DIR=../trained_models`
   - `KNOWLEDGE_BASE_DIR=../datasets/knowledge_base`

> **Note on Model Files**: Ensure `trained_models/` is committed or downloaded during build so Render can load `crop_random_forest.joblib` and `plant_disease_mobilenetv2.keras`.

## 3. Frontend Deployment on Vercel
`frontend/vercel.json` is preconfigured for React Router SPA rewrites.
1. On [Vercel](https://vercel.com), import the GitHub repository and set **Root Directory** to `frontend`.
2. Build settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_BASE_URL=https://your-render-service.onrender.com/api`
4. Deploy and copy your Vercel domain back into Render's `CORS_ORIGINS`.
