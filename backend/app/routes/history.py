"""User history and reports routes."""

import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.chat_history import ChatHistory
from app.models.crop_recommendation import CropRecommendation
from app.models.disease_report import DiseaseReport
from app.models.user import User
from app.models.weather_report import WeatherReport
from app.schemas.crop import CropRecommendationSummary
from app.schemas.dashboard import HistoryResponse
from app.schemas.disease import DiseaseReportSummary
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/history", tags=["History & Reports"])


@router.get("", response_model=HistoryResponse)
def get_user_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch complete user-specific history across all modules."""
    diseases = (
        db.query(DiseaseReport)
        .filter(DiseaseReport.user_id == current_user.id)
        .order_by(DiseaseReport.created_at.desc())
        .limit(50)
        .all()
    )
    crops = (
        db.query(CropRecommendation)
        .filter(CropRecommendation.user_id == current_user.id)
        .order_by(CropRecommendation.created_at.desc())
        .limit(50)
        .all()
    )
    weathers = (
        db.query(WeatherReport)
        .filter(WeatherReport.user_id == current_user.id)
        .order_by(WeatherReport.fetched_at.desc())
        .limit(30)
        .all()
    )
    chats = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(50)
        .all()
    )

    return HistoryResponse(
        disease_reports=[DiseaseReportSummary.model_validate(d) for d in diseases],
        crop_recommendations=[CropRecommendationSummary.model_validate(c) for c in crops],
        weather_reports=[
            {
                "id": w.id,
                "location": w.location,
                "temperature_c": w.temperature_c,
                "humidity": w.humidity,
                "rainfall_mm": w.rainfall_mm,
                "condition_text": w.condition_text,
                "advisory": w.advisory,
                "provider": w.provider,
                "fetched_at": w.fetched_at.isoformat(),
            }
            for w in weathers
        ],
        chat_history=[
            {
                "id": ch.id,
                "user_message": ch.user_message,
                "bot_response": ch.bot_response,
                "llm_provider": ch.llm_provider,
                "sources": json.loads(ch.sources_json) if ch.sources_json else [],
                "created_at": ch.created_at.isoformat(),
            }
            for ch in chats
        ],
    )
