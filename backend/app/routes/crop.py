"""Crop recommendation routes."""

import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.ml.crop_inference import crop_engine
from app.models.crop_recommendation import CropRecommendation
from app.models.user import User
from app.schemas.crop import CropRecommendRequest, CropRecommendResponse
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/crop", tags=["Crop Recommendation"])


@router.post("/recommend", response_model=CropRecommendResponse)
def recommend_crop(
    payload: CropRecommendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recommend suitable crops from soil nutrients and climate inputs using Random Forest."""
    features = {
        "N": payload.nitrogen,
        "P": payload.phosphorus,
        "K": payload.potassium,
        "ph": payload.ph,
        "temperature": payload.temperature,
        "humidity": payload.humidity,
        "rainfall": payload.rainfall,
    }
    try:
        crop, confidence, alternatives, guidance, model_version = crop_engine.predict(features)
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))

    guidance_summary = (
        f"Soil Prep: {guidance['soil_prep']} | "
        f"Season: {guidance['sowing_season']} | "
        f"Water: {guidance['water_management']} | "
        f"Nutrients: {guidance['nutrient_tip']}"
    )

    record = CropRecommendation(
        user_id=current_user.id,
        nitrogen=payload.nitrogen,
        phosphorus=payload.phosphorus,
        potassium=payload.potassium,
        ph=payload.ph,
        temperature=payload.temperature,
        humidity=payload.humidity,
        rainfall=payload.rainfall,
        recommended_crop=crop,
        confidence=confidence,
        top_alternatives_json=json.dumps(alternatives),
        cultivation_guidance=guidance_summary,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return CropRecommendResponse(
        recommendation_id=record.id,
        recommended_crop=crop,
        confidence=confidence,
        top_alternatives=alternatives,
        input_parameters=features,
        cultivation_guidance=guidance,
        agronomic_disclaimer=(
            "This prediction is based on historical dataset patterns and is NOT a guaranteed "
            "agronomic prescription. Validate soil organic carbon, drainage, local market demand, "
            "and seasonal water availability with a local extension advisor before planting."
        ),
        model_version=model_version,
        created_at=record.created_at,
    )
