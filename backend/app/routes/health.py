"""Health check and ML model readiness route."""

from pathlib import Path
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.utils.config import get_settings

router = APIRouter(prefix="/api/health", tags=["Health"])


@router.get("")
def health_check(db: Session = Depends(get_db)):
    """Verify API, database connectivity, and ML model availability."""
    settings = get_settings()
    db_ok = False
    db_error = None
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception as exc:
        db_error = str(exc)

    model_dir = Path(settings.MODEL_DIR)
    crop_model_ready = (model_dir / "crop_random_forest.joblib").exists()
    disease_model_ready = (model_dir / "plant_disease_mobilenetv2.keras").exists()
    llm_ready = bool(
        (settings.LLM_PROVIDER == "gemini" and settings.GEMINI_API_KEY)
        or (settings.LLM_PROVIDER == "openai" and settings.OPENAI_API_KEY)
    )

    return {
        "status": "healthy" if db_ok else "degraded",
        "app_name": settings.APP_NAME,
        "database_connected": db_ok,
        "database_error": db_error,
        "models": {
            "crop_random_forest_ready": crop_model_ready,
            "plant_disease_mobilenetv2_ready": disease_model_ready,
        },
        "integrations": {
            "weather_provider": settings.WEATHER_PROVIDER,
            "llm_provider": settings.LLM_PROVIDER,
            "llm_api_key_configured": llm_ready,
        },
    }
