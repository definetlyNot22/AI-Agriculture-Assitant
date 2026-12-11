"""
Train and evaluate the Random Forest Crop Recommendation model.
Evaluates on a held-out test split with Precision, Recall, F1-Score, and Confusion Matrix.
"""

import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from app.ml.generate_synthetic_datasets import generate_crop_dataset

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASET_DIR = PROJECT_ROOT / "datasets" / "crop_recommendation"
MODEL_DIR = PROJECT_ROOT / "trained_models"

FEATURE_COLUMNS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COLUMN = "label"


def resolve_crop_dataset() -> tuple[Path, str]:
    real_csv = DATASET_DIR / "Crop_recommendation.csv"
    if real_csv.exists():
        return real_csv, "real_crop_recommendation_csv"
    synthetic_csv = DATASET_DIR / "synthetic_crop_data.csv"
    if not synthetic_csv.exists():
        generate_crop_dataset()
    return synthetic_csv, "synthetic_development_dataset"


def train_crop_model() -> dict:
    dataset_path, dataset_source = resolve_crop_dataset()
    df = pd.read_csv(dataset_path)

    # Standardize and clean dataset
    missing_before = {col: int(df[col].isna().sum()) for col in FEATURE_COLUMNS}
    df = df.dropna(subset=[TARGET_COLUMN]).drop_duplicates().reset_index(drop=True)
    df[TARGET_COLUMN] = df[TARGET_COLUMN].astype(str).str.strip().str.lower()

    X = df[FEATURE_COLUMNS].apply(pd.to_numeric, errors="coerce")
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=200,
                    max_depth=16,
                    min_samples_split=3,
                    random_state=42,
                    class_weight="balanced",
                    n_jobs=-1,
                ),
            ),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    accuracy = float(accuracy_score(y_test, y_pred))
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_test, y_pred, average="weighted", zero_division=0
    )
    labels = sorted(y.unique().tolist())
    cm = confusion_matrix(y_test, y_pred, labels=labels).tolist()
    report = classification_report(
        y_test, y_pred, labels=labels, output_dict=True, zero_division=0
    )

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    model_path = MODEL_DIR / "crop_random_forest.joblib"
    metrics_path = MODEL_DIR / "crop_model_metrics.json"

    joblib.dump(
        {
            "pipeline": pipeline,
            "feature_columns": FEATURE_COLUMNS,
            "classes": labels,
            "dataset_source": dataset_source,
            "model_version": "rf-v1.0",
        },
        model_path,
    )

    metrics = {
        "model_version": "rf-v1.0",
        "algorithm": "RandomForestClassifier (with median SimpleImputer)",
        "dataset_path": str(dataset_path.name),
        "dataset_source": dataset_source,
        "total_samples": int(len(df)),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "missing_values_imputed": missing_before,
        "classes": labels,
        "test_accuracy": round(accuracy, 4),
        "weighted_precision": round(float(precision), 4),
        "weighted_recall": round(float(recall), 4),
        "weighted_f1_score": round(float(f1), 4),
        "confusion_matrix": {"labels": labels, "matrix": cm},
        "classification_report": report,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    results = train_crop_model()
    print(f"Dataset source: {results['dataset_source']}")
    print(f"Test Accuracy:  {results['test_accuracy']:.4f}")
    print(f"Weighted F1:    {results['weighted_f1_score']:.4f}")
    print(f"Saved model & metrics to {MODEL_DIR}")
