"""FastAPI entrypoint for Smart Agriculture Assistant."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.init_db import init_db
from app.routes import auth, chat, crop, dashboard, disease, health, history, weather
from app.utils.config import get_settings


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "AI-powered agricultural decision support API providing plant disease classification "
        "(MobileNetV2), crop recommendation (Random Forest), live weather advisories, and "
        "RAG-grounded farming guidance."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = list(
    dict.fromkeys(
        [
            "http://localhost:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "https://smart-agriculture-assistant-woad.vercel.app",
            *settings.CORS_ORIGINS,
        ]
    )
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(disease.router)
app.include_router(crop.router)
app.include_router(weather.router)
app.include_router(chat.router)
app.include_router(history.router)
app.include_router(dashboard.router)


@app.get("/")
def root():
    return {
        "message": "Smart Agriculture Assistant API is running.",
        "docs_url": "/docs",
        "health_url": "/api/health",
    }
