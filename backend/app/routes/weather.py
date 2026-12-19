"""Weather information routes."""

from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.models.weather_report import WeatherReport
from app.schemas.weather import WeatherResponse
from app.services.weather_service import get_weather_for_location
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/weather", tags=["Weather"])


@router.get("", response_model=WeatherResponse)
async def fetch_weather(
    location: Optional[str] = Query(default=None, max_length=150),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch live current weather and 5-day forecast for a location."""
    target_location = (location or current_user.location or "").strip()
    if not target_location:
        return WeatherResponse(
            available=False,
            provider="none",
            location="",
            error_message="Please provide a location query parameter or set your farm location in Profile.",
        )

    result = await get_weather_for_location(target_location)

    if result.get("available"):
        should_persist = not result.get("cached")
        if not should_persist:
            latest_user_report = (
                db.query(WeatherReport)
                .filter(WeatherReport.user_id == current_user.id)
                .order_by(WeatherReport.fetched_at.desc())
                .first()
            )
            if latest_user_report is None or latest_user_report.location != result["location"]:
                should_persist = True

        if should_persist:
            report = WeatherReport(
                user_id=current_user.id,
                location=result["location"],
                latitude=result.get("latitude"),
                longitude=result.get("longitude"),
                temperature_c=result["temperature_c"],
                humidity=result["humidity"],
                rainfall_mm=result["rainfall_mm"],
                condition_text=result["condition_text"],
                advisory=" | ".join(result.get("advisories", [])),
                provider=result["provider"],
            )
            db.add(report)
            db.commit()
    elif not result.get("last_successful_at"):
        latest_user_report = (
            db.query(WeatherReport)
            .filter(WeatherReport.user_id == current_user.id)
            .order_by(WeatherReport.fetched_at.desc())
            .first()
        )
        if latest_user_report is not None:
            result["last_successful_at"] = latest_user_report.fetched_at

    return WeatherResponse(**result)
