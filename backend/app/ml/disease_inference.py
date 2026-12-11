"""Inference module for the MobileNetV2 Plant Disease Classification model."""

import json
import os
from pathlib import Path
from typing import Dict, List, Tuple
import cv2
import numpy as np

from app.utils.config import get_settings

# Ensure Keras config/cache resides in a writable workspace/model directory
_keras_cache = Path(get_settings().MODEL_DIR) / ".keras_cache"
_keras_cache.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("KERAS_HOME", str(_keras_cache))

import tensorflow as tf

CONFIDENCE_UNCERTAINTY_THRESHOLD = 0.65
MARGIN_UNCERTAINTY_THRESHOLD = 0.18

DISEASE_GUIDANCE: Dict[str, List[str]] = {
    "Early_blight": [
        "Prune and safely dispose of severely spotted lower leaves (do not compost diseased debris).",
        "Apply organic straw or plastic mulch around plant bases to stop soil splash onto foliage.",
        "Switch to morning base/drip irrigation instead of evening overhead watering.",
        "If lesions continue spreading, consult an agronomist regarding targeted protectant fungicides (e.g., copper or mancozeb) per label directions.",
    ],
    "Late_blight": [
        "Isolate or remove heavily blighted foliage immediately—Late Blight spreads rapidly in cool, damp weather.",
        "Avoid working among wet plants to prevent carrying spores across rows.",
        "Inspect neighboring tomato/potato plants daily, especially leaf undersides for white mold.",
        "Contact your local agricultural extension office promptly for locally approved blight control schedules.",
    ],
    "Bacterial_spot": [
        "Avoid touching or pruning plants while leaves are wet, as bacteria spread easily via water droplets and tools.",
        "Sanitize pruning shears with 70% isopropyl alcohol or diluted bleach between plants.",
        "Remove heavily infected leaves and improve airflow between plants.",
        "Consider approved copper-based bactericides preventively if wet weather persists.",
    ],
    "healthy": [
        "Foliage appears healthy based on the scanned leaf.",
        "Continue routine weekly scouting of upper and lower leaf surfaces.",
        "Maintain balanced NPK nutrition, proper plant spacing, and morning root-zone irrigation.",
    ],
}


def _parse_class_label(raw_label: str) -> Tuple[str, str, bool]:
    if "___" in raw_label:
        crop, cond = raw_label.split("___", 1)
    else:
        crop, cond = "Plant", raw_label
    is_healthy = "healthy" in cond.lower()
    clean_crop = crop.replace("_", " ").strip()
    clean_cond = cond.replace("_", " ").strip()
    return clean_crop, clean_cond, is_healthy


def _get_guidance(raw_label: str, is_uncertain: bool) -> List[str]:
    if is_uncertain:
        return [
            "Model confidence is uncertain or the photo is unclear—do NOT apply chemical sprays based solely on this scan.",
            "Retake a sharp, well-lit close-up of a single affected leaf against a plain background.",
            "Consult a local agricultural extension officer or plant clinic before taking treatment action.",
        ]
    for key, steps in DISEASE_GUIDANCE.items():
        if key.lower() in raw_label.lower():
            return steps
    return [
        "Inspect both sides of affected leaves and neighboring plants for progression.",
        "Improve air circulation, remove decaying debris, and avoid overhead evening watering.",
        "Verify diagnosis with an agronomist before applying crop protection products.",
    ]


class PlantDiseaseEngine:
    """Lazy-loading wrapper around the trained Keras MobileNetV2 model."""

    def __init__(self) -> None:
        self._model = None
        self._class_names: List[str] = []
        self._model_version: str = "mobilenetv2-v1.0"

    def _load(self) -> None:
        if self._model is None:
            model_dir = Path(get_settings().MODEL_DIR)
            model_path = model_dir / "plant_disease_mobilenetv2.keras"
            classes_path = model_dir / "disease_class_indices.json"
            if not model_path.exists() or not classes_path.exists():
                raise RuntimeError(
                    f"Trained plant disease model not found in {model_dir}. "
                    "Run `python -m app.ml.train_disease_model` from backend/ to train it."
                )
            self._model = tf.keras.models.load_model(model_path)
            meta = json.loads(classes_path.read_text(encoding="utf-8"))
            self._class_names = meta["class_names"]
            self._model_version = meta.get("model_version", "mobilenetv2-v1.0")

    def predict(
        self, rgb_image: np.ndarray, quality_info: dict
    ) -> dict:
        self._load()

        resized = cv2.resize(rgb_image, (224, 224), interpolation=cv2.INTER_AREA)
        batch = np.expand_dims(resized.astype(np.float32), axis=0)
        probs = self._model.predict(batch, verbose=0)[0]

        ranked_indices = np.argsort(probs)[::-1]
        top_predictions = []
        for idx in ranked_indices[:3]:
            raw_lbl = self._class_names[int(idx)]
            crop, cond, _ = _parse_class_label(raw_lbl)
            top_predictions.append(
                {
                    "label": raw_lbl,
                    "crop": crop,
                    "condition": cond,
                    "confidence": round(float(probs[int(idx)]), 4),
                }
            )

        best_idx = int(ranked_indices[0])
        second_prob = float(probs[int(ranked_indices[1])]) if len(ranked_indices) > 1 else 0.0
        best_prob = float(probs[best_idx])
        best_raw = self._class_names[best_idx]
        crop_name, disease_name, is_healthy = _parse_class_label(best_raw)

        uncertainty_reasons: List[str] = list(quality_info.get("warnings", []))
        if best_prob < CONFIDENCE_UNCERTAINTY_THRESHOLD:
            uncertainty_reasons.append(
                f"Model confidence ({best_prob * 100:.1f}%) is below the {CONFIDENCE_UNCERTAINTY_THRESHOLD * 100:.0f}% reliability threshold."
            )
        if (best_prob - second_prob) < MARGIN_UNCERTAINTY_THRESHOLD and len(ranked_indices) > 1:
            uncertainty_reasons.append(
                "Prediction probabilities are closely split between multiple conditions."
            )

        is_uncertain = len(uncertainty_reasons) > 0
        next_steps = _get_guidance(best_raw, is_uncertain)

        return {
            "crop_name": crop_name,
            "predicted_disease": disease_name,
            "confidence": round(best_prob, 4),
            "is_healthy": is_healthy and not is_uncertain,
            "is_uncertain": is_uncertain,
            "uncertainty_reasons": uncertainty_reasons,
            "top_predictions": top_predictions,
            "recommended_next_steps": next_steps,
            "model_version": self._model_version,
        }


disease_engine = PlantDiseaseEngine()
