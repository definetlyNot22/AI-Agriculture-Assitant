"""Tests for Crop Recommendation and Plant Disease ML pipelines and inference."""

import json
from pathlib import Path
import numpy as np
import cv2

from app.ml.crop_inference import crop_engine
from app.ml.disease_inference import disease_engine
from app.utils.config import get_settings
from app.utils.image_utils import assess_image_quality, validate_and_decode_image


def test_crop_model_metrics_and_inference():
    model_dir = Path(get_settings().MODEL_DIR)
    metrics_path = model_dir / "crop_model_metrics.json"
    assert metrics_path.exists(), "crop_model_metrics.json should exist after training."

    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    assert 0.0 <= metrics["test_accuracy"] <= 1.0
    assert 0.0 <= metrics["weighted_f1_score"] <= 1.0
    assert "confusion_matrix" in metrics

    crop, conf, alternatives, guidance, version = crop_engine.predict(
        {
            "N": 82,
            "P": 48,
            "K": 40,
            "temperature": 24.0,
            "humidity": 82.0,
            "ph": 6.4,
            "rainfall": 235.0,
        }
    )
    assert isinstance(crop, str) and len(crop) > 0
    assert 0.0 <= conf <= 1.0
    assert len(alternatives) == 3
    assert "soil_prep" in guidance
    assert version.startswith("rf-")


def test_disease_model_metrics_and_inference():
    model_dir = Path(get_settings().MODEL_DIR)
    metrics_path = model_dir / "disease_model_metrics.json"
    assert metrics_path.exists(), "disease_model_metrics.json should exist after training."

    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    assert 0.0 <= metrics["test_accuracy"] <= 1.0
    assert "confusion_matrix" in metrics

    # Test with a sample test image from datasets/plant_disease/test
    dataset_dir = Path(get_settings().DATASET_DIR) / "plant_disease" / "test"
    sample_img_path = next(dataset_dir.rglob("*.jpg"))
    raw_bytes = sample_img_path.read_bytes()
    rgb, quality = validate_and_decode_image(raw_bytes, sample_img_path.name, "image/jpeg")

    res = disease_engine.predict(rgb_image=rgb, quality_info=quality)
    assert "predicted_disease" in res
    assert 0.0 <= res["confidence"] <= 1.0
    assert len(res["top_predictions"]) >= 1
    assert len(res["recommended_next_steps"]) >= 1


def test_unclear_blurry_image_flags_uncertainty():
    # Solid dark blurry image should fail clarity checks
    dark_blurry = np.full((224, 224, 3), 10, dtype=np.uint8)
    quality = assess_image_quality(dark_blurry)
    assert quality["is_clear"] is False
    assert len(quality["warnings"]) >= 1

    res = disease_engine.predict(rgb_image=dark_blurry, quality_info=quality)
    assert res["is_uncertain"] is True
    assert len(res["uncertainty_reasons"]) >= 1
