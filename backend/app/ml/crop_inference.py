"""Inference module for the Random Forest Crop Recommendation model."""

from pathlib import Path
from typing import Dict, List, Tuple
import joblib
import pandas as pd

from app.utils.config import get_settings

CROP_GUIDANCE: Dict[str, Dict[str, str]] = {
    "rice": {
        "soil_prep": "Puddle loamy/clayey soil 2-3 times; target pH 5.5-7.0.",
        "sowing_season": "Kharif (June-July transplanting of 21-25 day seedlings).",
        "water_management": "Maintain 2-5 cm standing water during vegetative growth; drain 10 days before harvest.",
        "nutrient_tip": "Split Nitrogen into basal, active tillering, and panicle initiation stages.",
    },
    "wheat": {
        "soil_prep": "Prepare a fine, well-drained seedbed in loamy soil (pH 6.0-7.5).",
        "sowing_season": "Rabi (November sowing at 20-22.5 cm row spacing).",
        "water_management": "Prioritize Crown Root Initiation irrigation at 20-25 days after sowing.",
        "nutrient_tip": "Apply full P and K at sowing; split Nitrogen at sowing and first irrigation.",
    },
    "maize": {
        "soil_prep": "Use ridge-and-furrow beds in well-drained loam (pH 5.5-7.5); avoid waterlogging.",
        "sowing_season": "Kharif or Spring/Rabi depending on local frost risk.",
        "water_management": "Critical moisture needed at knee-high, tasseling, and silking stages.",
        "nutrient_tip": "Side-dress Nitrogen and earth up rows at knee-high stage to prevent lodging.",
    },
    "chickpea": {
        "soil_prep": "Coarse tilth in well-drained loam (pH 6.0-7.5); avoid saline or waterlogged soils.",
        "sowing_season": "Rabi (October-November) using Rhizobium-inoculated seed.",
        "water_management": "Requires minimal water; one pre-flowering irrigation boosts pod set.",
        "nutrient_tip": "Legumes fix atmospheric N; prioritize Phosphorus and Sulfur at sowing.",
    },
    "cotton": {
        "soil_prep": "Deep plowing in black Vertisol or alluvial loam (pH 6.0-8.0).",
        "sowing_season": "Kharif / early summer with frost-free 180-200 day growing window.",
        "water_management": "Critical irrigation at square formation, flowering, and boll development.",
        "nutrient_tip": "Balance K with N to improve fiber strength and reduce sucking pest susceptibility.",
    },
    "tomato": {
        "soil_prep": "Well-drained sandy loam rich in organic compost (pH 6.0-7.0).",
        "sowing_season": "Transplant 25-30 day seedlings on raised beds with mulching.",
        "water_management": "Use drip or furrow irrigation at soil line; avoid wetting foliage in evening.",
        "nutrient_tip": "Ensure adequate Calcium and Boron to prevent blossom-end rot and fruit cracking.",
    },
    "potato": {
        "soil_prep": "Loose, well-aerated sandy loam (pH 5.2-6.4 to suppress common scab).",
        "sowing_season": "Cool season planting (15-20°C) using certified disease-free seed tubers.",
        "water_management": "Keep soil evenly moist during tuber initiation; avoid waterlogging.",
        "nutrient_tip": "High Potassium demand for tuber bulking; earth up ridges 30 days after planting.",
    },
    "banana": {
        "soil_prep": "Deep, fertile, well-drained loam (pH 5.5-7.0) enriched with compost.",
        "sowing_season": "Year-round in tropical climates using tissue-culture plantlets.",
        "water_management": "Drip irrigation with heavy organic mulching conserves moisture.",
        "nutrient_tip": "High Potassium and Nitrogen feeder; apply in regular monthly/bimonthly splits.",
    },
    "mango": {
        "soil_prep": "Deep, well-drained alluvial or lateritic loam (pH 5.5-7.5).",
        "sowing_season": "Plant grafted saplings at onset of monsoon; protect young trees from frost.",
        "water_management": "Withhold irrigation before flowering to encourage panicle initiation; irrigate during fruit set.",
        "nutrient_tip": "Apply FYM and balanced NPK around the drip line post-harvest.",
    },
    "coffee": {
        "soil_prep": "Humus-rich, slightly acidic forest loam (pH 6.0-6.5) under filtered shade.",
        "sowing_season": "Transplant seedlings during monsoon under shade trees.",
        "water_management": "Ensure good slope drainage during heavy rain; blossom showers aid uniform flowering.",
        "nutrient_tip": "Maintain mulch and apply split NPK + lime if pH drops below 5.5.",
    },
}


class CropRecommendationEngine:
    """Lazy-loading wrapper around the trained scikit-learn Random Forest pipeline."""

    def __init__(self) -> None:
        self._artifact = None

    def _load(self) -> dict:
        if self._artifact is None:
            model_path = Path(get_settings().MODEL_DIR) / "crop_random_forest.joblib"
            if not model_path.exists():
                raise RuntimeError(
                    f"Trained crop model not found at {model_path}. "
                    "Run `python -m app.ml.train_crop_model` from backend/ to train it."
                )
            self._artifact = joblib.load(model_path)
        return self._artifact

    def predict(self, features: Dict[str, float]) -> Tuple[str, float, List[Dict[str, float]], Dict[str, str], str]:
        artifact = self._load()
        pipeline = artifact["pipeline"]
        cols = artifact["feature_columns"]
        model_version = artifact.get("model_version", "rf-v1.0")

        row_df = pd.DataFrame([{col: features[col] for col in cols}])
        probs = pipeline.predict_proba(row_df)[0]
        classes = list(pipeline.classes_)

        ranked = sorted(
            zip(classes, probs),
            key=lambda item: float(item[1]),
            reverse=True,
        )
        top_crop, top_prob = ranked[0]
        alternatives = [
            {"crop": str(c), "confidence": round(float(p), 4)}
            for c, p in ranked[:3]
        ]

        guidance = CROP_GUIDANCE.get(
            str(top_crop).lower(),
            {
                "soil_prep": "Conduct a local soil test and incorporate well-decomposed organic matter before sowing.",
                "sowing_season": "Align planting with local monsoon/temperature windows.",
                "water_management": "Avoid waterlogging and irrigate during flowering and grain/fruit fill.",
                "nutrient_tip": "Follow soil-test-based 4R nutrient stewardship.",
            },
        )
        return str(top_crop), round(float(top_prob), 4), alternatives, guidance, model_version


crop_engine = CropRecommendationEngine()
