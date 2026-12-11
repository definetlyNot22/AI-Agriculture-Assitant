"""Plant disease detection routes."""

import json
from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.ml.disease_inference import disease_engine
from app.models.disease_report import DiseaseReport
from app.models.user import User
from app.schemas.disease import DiseasePredictResponse, DiseaseReportSummary
from app.utils.config import get_settings
from app.utils.image_utils import validate_and_decode_image
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/disease", tags=["Plant Disease Detection"])


@router.post("/predict", response_model=DiseasePredictResponse)
async def predict_plant_disease(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze an uploaded plant leaf image using MobileNetV2 and save the report."""
    raw_bytes = await file.read()
    try:
        rgb_image, quality_info = validate_and_decode_image(
            file_bytes=raw_bytes,
            filename=file.filename or "",
            content_type=file.content_type,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    try:
        prediction = disease_engine.predict(rgb_image=rgb_image, quality_info=quality_info)
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))

    # Persist sanitized upload copy for traceability
    settings = get_settings()
    safe_ext = Path(file.filename or "leaf.jpg").suffix.lower()
    saved_filename = f"user_{current_user.id}_{uuid4().hex[:12]}{safe_ext}"
    (Path(settings.UPLOAD_DIR) / saved_filename).write_bytes(raw_bytes)

    warning_text = (
        " | ".join(prediction["uncertainty_reasons"])
        if prediction["uncertainty_reasons"]
        else None
    )
    guidance_text = "\n".join(prediction["recommended_next_steps"])

    report = DiseaseReport(
        user_id=current_user.id,
        image_filename=file.filename or saved_filename,
        crop_name=prediction["crop_name"],
        predicted_disease=prediction["predicted_disease"],
        confidence=prediction["confidence"],
        is_healthy=prediction["is_healthy"],
        is_uncertain=prediction["is_uncertain"],
        quality_warning=warning_text,
        guidance=guidance_text,
        model_version=prediction["model_version"],
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return DiseasePredictResponse(
        report_id=report.id,
        image_filename=report.image_filename,
        crop_name=prediction["crop_name"],
        predicted_disease=prediction["predicted_disease"],
        confidence=prediction["confidence"],
        is_healthy=prediction["is_healthy"],
        is_uncertain=prediction["is_uncertain"],
        uncertainty_reasons=prediction["uncertainty_reasons"],
        quality_info=quality_info,
        top_predictions=prediction["top_predictions"],
        recommended_next_steps=prediction["recommended_next_steps"],
        diagnostic_disclaimer=(
            "Model confidence reflects classification probability on the trained dataset and is NOT a "
            "definitive laboratory or field diagnosis. Always verify symptoms with a local agronomist "
            "before applying chemical treatments."
        ),
        model_version=prediction["model_version"],
        created_at=report.created_at,
    )


@router.get("/reports", response_model=list[DiseaseReportSummary])
def list_disease_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return previous plant disease detection reports for the current user."""
    reports = (
        db.query(DiseaseReport)
        .filter(DiseaseReport.user_id == current_user.id)
        .order_by(DiseaseReport.created_at.desc())
        .limit(50)
        .all()
    )
    return [DiseaseReportSummary.model_validate(r) for r in reports]
