"""Farmer dashboard analytics routes computed strictly from real DB records."""

from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.chat_history import ChatHistory
from app.models.crop_recommendation import CropRecommendation
from app.models.disease_report import DiseaseReport
from app.models.user import User
from app.models.weather_report import WeatherReport
from app.schemas.dashboard import (
    ActivityItem,
    CropDistributionItem,
    DashboardResponse,
    DiseaseDistributionItem,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Aggregate real farmer activity metrics, breakdowns, and insights from the database."""
    diseases = (
        db.query(DiseaseReport)
        .filter(DiseaseReport.user_id == current_user.id)
        .order_by(DiseaseReport.created_at.desc())
        .all()
    )
    crops = (
        db.query(CropRecommendation)
        .filter(CropRecommendation.user_id == current_user.id)
        .order_by(CropRecommendation.created_at.desc())
        .all()
    )
    latest_weather_row = (
        db.query(WeatherReport)
        .filter(WeatherReport.user_id == current_user.id)
        .order_by(WeatherReport.fetched_at.desc())
        .first()
    )
    chats = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .all()
    )

    total_scans = len(diseases)
    healthy_scans = sum(1 for d in diseases if d.is_healthy)
    diseased_or_uncertain = total_scans - healthy_scans

    disease_counts = Counter(
        f"{d.crop_name}: {d.predicted_disease}" if d.crop_name else d.predicted_disease
        for d in diseases
    )
    crop_counts = Counter(c.recommended_crop.title() for c in crops)

    activities: list[ActivityItem] = []
    for d in diseases[:5]:
        status_tag = "Uncertain" if d.is_uncertain else ("Healthy" if d.is_healthy else "Attention")
        activities.append(
            ActivityItem(
                id=d.id,
                activity_type="disease_scan",
                title=f"Leaf Scan ({status_tag}): {d.crop_name or 'Plant'} - {d.predicted_disease}",
                summary=f"Confidence: {d.confidence * 100:.1f}% | File: {d.image_filename}",
                timestamp=d.created_at,
            )
        )
    for c in crops[:5]:
        activities.append(
            ActivityItem(
                id=c.id,
                activity_type="crop_recommendation",
                title=f"Crop Suggestion: {c.recommended_crop.title()}",
                summary=f"NPK {c.nitrogen:.0f}-{c.phosphorus:.0f}-{c.potassium:.0f}, pH {c.ph:.1f} ({c.confidence * 100:.1f}%)",
                timestamp=c.created_at,
            )
        )
    for ch in chats[:5]:
        activities.append(
            ActivityItem(
                id=ch.id,
                activity_type="chat_query",
                title="AI Assistant Question",
                summary=ch.user_message[:90] + ("..." if len(ch.user_message) > 90 else ""),
                timestamp=ch.created_at,
            )
        )

    activities.sort(key=lambda item: item.timestamp, reverse=True)

    insights: list[str] = []
    if total_scans == 0:
        insights.append("Upload a plant leaf photo in Plant Disease Detection to begin tracking crop health.")
    else:
        healthy_pct = (healthy_scans / total_scans) * 100.0
        insights.append(
            f"{healthy_scans} of {total_scans} leaf scan(s) ({healthy_pct:.0f}%) were classified as healthy."
        )
        uncertain_count = sum(1 for d in diseases if d.is_uncertain)
        if uncertain_count > 0:
            insights.append(
                f"{uncertain_count} scan(s) were flagged as uncertain due to image clarity or low confidence—retake in bright daylight."
            )

    if crops:
        top_crop = crop_counts.most_common(1)[0][0]
        insights.append(
            f"Your soil inputs most frequently matched {top_crop} across {len(crops)} recommendation run(s)."
        )
    else:
        insights.append("Run a Soil & Crop Recommendation check to see suitable crop options for your NPK and pH.")

    latest_weather = None
    if latest_weather_row:
        latest_weather = {
            "location": latest_weather_row.location,
            "temperature_c": latest_weather_row.temperature_c,
            "humidity": latest_weather_row.humidity,
            "rainfall_mm": latest_weather_row.rainfall_mm,
            "condition_text": latest_weather_row.condition_text,
            "advisory": latest_weather_row.advisory,
            "provider": latest_weather_row.provider,
            "fetched_at": latest_weather_row.fetched_at.isoformat(),
        }

    return DashboardResponse(
        total_disease_scans=total_scans,
        healthy_scans=healthy_scans,
        diseased_or_uncertain_scans=diseased_or_uncertain,
        total_crop_recommendations=len(crops),
        total_chat_queries=len(chats),
        latest_weather=latest_weather,
        disease_breakdown=[
            DiseaseDistributionItem(label=k, count=v) for k, v in disease_counts.most_common(6)
        ],
        crop_breakdown=[
            CropDistributionItem(crop=k, count=v) for k, v in crop_counts.most_common(6)
        ],
        recent_activities=activities[:8],
        insights=insights,
    )
