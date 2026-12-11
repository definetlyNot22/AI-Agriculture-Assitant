"""Pydantic schemas for crop recommendation."""

from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict


class CropRecommendRequest(BaseModel):
    nitrogen: float = Field(..., ge=0, le=300, description="Soil Nitrogen (kg/ha or ratio)")
    phosphorus: float = Field(..., ge=0, le=300, description="Soil Phosphorus (kg/ha or ratio)")
    potassium: float = Field(..., ge=0, le=350, description="Soil Potassium (kg/ha or ratio)")
    ph: float = Field(..., ge=3.0, le=10.5, description="Soil pH (3.0 - 10.5)")
    temperature: float = Field(..., ge=-5.0, le=55.0, description="Temperature (°C)")
    humidity: float = Field(..., ge=0.0, le=100.0, description="Relative Humidity (%)")
    rainfall: float = Field(..., ge=0.0, le=1000.0, description="Rainfall (mm)")


class CropAlternative(BaseModel):
    crop: str
    confidence: float


class CropRecommendResponse(BaseModel):
    recommendation_id: int
    recommended_crop: str
    confidence: float
    top_alternatives: List[CropAlternative]
    input_parameters: Dict[str, float]
    cultivation_guidance: Dict[str, str]
    agronomic_disclaimer: str
    model_version: str
    created_at: datetime


class CropRecommendationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nitrogen: float
    phosphorus: float
    potassium: float
    ph: float
    temperature: float
    humidity: float
    rainfall: float
    recommended_crop: str
    confidence: float
    cultivation_guidance: str
    created_at: datetime
