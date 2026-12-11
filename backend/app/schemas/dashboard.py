"""Pydantic schemas for dashboard and history endpoints."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from app.schemas.disease import DiseaseReportSummary
from app.schemas.crop import CropRecommendationSummary


class ActivityItem(BaseModel):
    id: int
    activity_type: str
    title: str
    summary: str
    timestamp: datetime


class DiseaseDistributionItem(BaseModel):
    label: str
    count: int


class CropDistributionItem(BaseModel):
    crop: str
    count: int


class DashboardResponse(BaseModel):
    total_disease_scans: int
    healthy_scans: int
    diseased_or_uncertain_scans: int
    total_crop_recommendations: int
    total_chat_queries: int
    latest_weather: Optional[dict] = None
    disease_breakdown: List[DiseaseDistributionItem]
    crop_breakdown: List[CropDistributionItem]
    recent_activities: List[ActivityItem]
    insights: List[str]


class HistoryResponse(BaseModel):
    disease_reports: List[DiseaseReportSummary]
    crop_recommendations: List[CropRecommendationSummary]
    weather_reports: List[dict]
    chat_history: List[dict]
