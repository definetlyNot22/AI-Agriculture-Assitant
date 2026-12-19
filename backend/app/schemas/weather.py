"""Pydantic schemas for weather intelligence."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class ForecastDay(BaseModel):
    date: str
    temp_min_c: float
    temp_max_c: float
    precipitation_mm: float
    humidity_mean: Optional[float] = None
    condition: str


class WeatherResponse(BaseModel):
    available: bool
    provider: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    temperature_c: Optional[float] = None
    humidity: Optional[float] = None
    rainfall_mm: Optional[float] = None
    wind_speed_kmh: Optional[float] = None
    condition_text: Optional[str] = None
    forecast: List[ForecastDay] = []
    advisories: List[str] = []
    error_message: Optional[str] = None
    fetched_at: Optional[datetime] = None
    last_successful_at: Optional[datetime] = None
    cached: bool = False
    is_stale: bool = False
    cache_age_seconds: Optional[int] = None
    cooldown_active: bool = False
    retry_after_seconds: Optional[int] = None
    cooldown_until: Optional[datetime] = None
    notice: Optional[str] = None
