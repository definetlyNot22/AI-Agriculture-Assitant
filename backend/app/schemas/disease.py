"""Pydantic schemas for plant disease detection."""

from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class DiseasePredictionItem(BaseModel):
    label: str
    crop: str
    condition: str
    confidence: float


class ImageQualityInfo(BaseModel):
    width: int
    height: int
    blur_score: float
    brightness: float
    foliage_ratio: float
    is_clear: bool
    warnings: List[str]


class DiseasePredictResponse(BaseModel):
    report_id: int
    image_filename: str
    crop_name: str
    predicted_disease: str
    confidence: float
    is_healthy: bool
    is_uncertain: bool
    uncertainty_reasons: List[str]
    quality_info: ImageQualityInfo
    top_predictions: List[DiseasePredictionItem]
    recommended_next_steps: List[str]
    diagnostic_disclaimer: str
    model_version: str
    created_at: datetime


class DiseaseReportSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_filename: str
    crop_name: Optional[str]
    predicted_disease: str
    confidence: float
    is_healthy: bool
    is_uncertain: bool
    quality_warning: Optional[str]
    guidance: str
    model_version: str
    created_at: datetime
