"""
Generate clearly labeled synthetic development datasets for:
1. Crop Recommendation (CSV with realistic agronomic ranges and intentional missing values)
2. Plant Disease Detection (224x224 RGB leaf images across 6 classes split into train/val/test)

NOTE: For production accuracy, replace these synthetic development datasets with
real-world benchmark datasets (Kaggle Crop Recommendation & PlantVillage) as
documented in datasets/README.md.
"""

from pathlib import Path
import random
import cv2
import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[3]
CROP_CSV_PATH = PROJECT_ROOT / "datasets" / "crop_recommendation" / "synthetic_crop_data.csv"
PLANT_DISEASE_DIR = PROJECT_ROOT / "datasets" / "plant_disease"

# (N, P, K, temp_C, humidity_%, ph, rainfall_mm) -> (mean, std)
CROP_PROFILES = {
    "rice":       ((80, 48, 40, 23.7, 82.0, 6.4, 236.0), (14, 8, 6, 2.2, 4.0, 0.5, 35.0)),
    "wheat":      ((85, 55, 45, 18.5, 58.0, 6.8, 72.0),  (12, 9, 8, 2.5, 7.0, 0.4, 15.0)),
    "maize":      ((78, 48, 20, 22.4, 65.0, 6.2, 85.0),  (15, 8, 5, 2.6, 6.5, 0.5, 18.0)),
    "chickpea":   ((40, 68, 80, 19.0, 17.0, 7.3, 80.0),  (10, 9, 8, 2.2, 4.5, 0.4, 14.0)),
    "cotton":     ((118, 46, 20, 24.0, 79.0, 6.9, 80.0), (14, 7, 5, 2.0, 5.0, 0.4, 15.0)),
    "tomato":     ((95, 65, 55, 23.0, 68.0, 6.4, 65.0),  (12, 9, 8, 2.2, 6.0, 0.4, 14.0)),
    "potato":     ((105, 70, 85, 17.5, 76.0, 5.8, 68.0), (14, 10, 10, 2.0, 5.0, 0.4, 12.0)),
    "banana":     ((100, 82, 50, 27.4, 80.0, 6.0, 105.0),(12, 9, 7, 1.8, 4.5, 0.4, 18.0)),
    "mango":      ((20, 27, 30, 31.2, 50.0, 5.8, 95.0),  (8, 7, 6, 2.5, 6.0, 0.5, 16.0)),
    "coffee":     ((101, 29, 30, 25.5, 59.0, 6.8, 158.0),(13, 6, 5, 1.8, 5.5, 0.4, 24.0)),
}

DISEASE_CLASSES = [
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Bacterial_spot",
    "Tomato___healthy",
    "Potato___Early_blight",
    "Potato___healthy",
]


def generate_crop_dataset(samples_per_crop: int = 220, seed: int = 42) -> Path:
    rng = np.random.default_rng(seed)
    rows = []
    for crop, (means, stds) in CROP_PROFILES.items():
        for _ in range(samples_per_crop):
            n = np.clip(rng.normal(means[0], stds[0]), 0, 200)
            p = np.clip(rng.normal(means[1], stds[1]), 0, 200)
            k = np.clip(rng.normal(means[2], stds[2]), 0, 250)
            temp = np.clip(rng.normal(means[3], stds[3]), 5, 45)
            hum = np.clip(rng.normal(means[4], stds[4]), 10, 99)
            ph = np.clip(rng.normal(means[5], stds[5]), 4.2, 9.0)
            rain = np.clip(rng.normal(means[6], stds[6]), 15, 350)
            rows.append(
                {
                    "N": round(float(n), 2),
                    "P": round(float(p), 2),
                    "K": round(float(k), 2),
                    "temperature": round(float(temp), 2),
                    "humidity": round(float(hum), 2),
                    "ph": round(float(ph), 2),
                    "rainfall": round(float(rain), 2),
                    "label": crop,
                }
            )

    df = pd.DataFrame(rows).sample(frac=1.0, random_state=seed).reset_index(drop=True)

    # Inject a small number (~1%) of missing values to verify imputation in training
    for col in ["N", "P", "ph", "rainfall"]:
        missing_idx = rng.choice(df.index, size=max(3, len(df) // 100), replace=False)
        df.loc[missing_idx, col] = np.nan

    CROP_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(CROP_CSV_PATH, index=False)
    return CROP_CSV_PATH


def _draw_synthetic_leaf(class_name: str, rng: random.Random, np_rng: np.random.Generator) -> np.ndarray:
    """Render a 224x224 RGB synthetic leaf image with realistic color & lesion patterns."""
    size = 224
    # Soil / natural studio background
    bg_tone = rng.choice([(215, 222, 212), (185, 195, 180), (140, 128, 112), (225, 228, 220)])
    img = np.full((size, size, 3), bg_tone, dtype=np.uint8)
    noise = np_rng.integers(-10, 11, size=(size, size, 3), dtype=np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    cx = size // 2 + rng.randint(-14, 14)
    cy = size // 2 + rng.randint(-14, 14)
    angle = rng.uniform(-35, 35)

    is_potato = class_name.startswith("Potato")
    ax_major = rng.randint(68, 84) if not is_potato else rng.randint(60, 74)
    ax_minor = rng.randint(38, 52) if not is_potato else rng.randint(44, 58)

    # Base leaf color
    if class_name.endswith("healthy"):
        leaf_color = (rng.randint(38, 65), rng.randint(125, 168), rng.randint(42, 72))
    elif "Late_blight" in class_name:
        leaf_color = (rng.randint(55, 82), rng.randint(105, 138), rng.randint(48, 70))
    else:
        leaf_color = (rng.randint(52, 85), rng.randint(118, 152), rng.randint(45, 72))

    leaf_mask = np.zeros((size, size), dtype=np.uint8)
    cv2.ellipse(leaf_mask, (cx, cy), (ax_minor, ax_major), angle, 0, 360, 255, -1)

    # Paint leaf onto canvas
    leaf_layer = img.copy()
    cv2.ellipse(leaf_layer, (cx, cy), (ax_minor, ax_major), angle, 0, 360, leaf_color, -1)

    # Midrib and lateral veins
    rad = np.deg2rad(angle - 90)
    dx = int(np.cos(rad) * ax_major * 0.85)
    dy = int(np.sin(rad) * ax_major * 0.85)
    vein_color = (min(255, leaf_color[0] + 28), min(255, leaf_color[1] + 35), min(255, leaf_color[2] + 22))
    cv2.line(leaf_layer, (cx - dx, cy - dy), (cx + dx, cy + dy), vein_color, 2)
    for t in (-0.5, -0.25, 0.0, 0.25, 0.5):
        vx = int(cx + dx * t)
        vy = int(cy + dy * t)
        perp = rad + np.pi / 2
        vlen = int(ax_minor * 0.65)
        cv2.line(
            leaf_layer,
            (vx, vy),
            (int(vx + np.cos(perp) * vlen), int(vy + np.sin(perp) * vlen)),
            vein_color,
            1,
        )
        cv2.line(
            leaf_layer,
            (vx, vy),
            (int(vx - np.cos(perp) * vlen), int(vy - np.sin(perp) * vlen)),
            vein_color,
            1,
        )

    # Disease lesions clipped inside leaf_mask
    inside_pts = np.argwhere(leaf_mask > 0)
    if len(inside_pts) > 0:
        if "Early_blight" in class_name:
            # Concentric brown bullseye rings with yellow halo
            for _ in range(rng.randint(5, 10)):
                py, px = inside_pts[rng.randrange(len(inside_pts))]
                r_outer = rng.randint(8, 16)
                cv2.circle(leaf_layer, (int(px), int(py)), r_outer + 3, (195, 190, 65), -1)
                cv2.circle(leaf_layer, (int(px), int(py)), r_outer, (95, 58, 32), -1)
                cv2.circle(leaf_layer, (int(px), int(py)), max(3, r_outer // 2), (65, 38, 20), 2)
        elif "Late_blight" in class_name:
            # Large irregular water-soaked dark blotches with pale border
            for _ in range(rng.randint(3, 6)):
                py, px = inside_pts[rng.randrange(len(inside_pts))]
                rx, ry = rng.randint(14, 28), rng.randint(12, 24)
                rot = rng.uniform(0, 180)
                cv2.ellipse(leaf_layer, (int(px), int(py)), (rx + 4, ry + 4), rot, 0, 360, (175, 185, 145), -1)
                cv2.ellipse(leaf_layer, (int(px), int(py)), (rx, ry), rot, 0, 360, (52, 48, 38), -1)
        elif "Bacterial_spot" in class_name:
            # Many small dark circular pinpoints/spots with faint yellow halo
            for _ in range(rng.randint(18, 34)):
                py, px = inside_pts[rng.randrange(len(inside_pts))]
                r = rng.randint(2, 5)
                cv2.circle(leaf_layer, (int(px), int(py)), r + 2, (165, 172, 62), -1)
                cv2.circle(leaf_layer, (int(px), int(py)), r, (38, 28, 22), -1)

    mask_bool = leaf_mask > 0
    img[mask_bool] = leaf_layer[mask_bool]
    img = cv2.GaussianBlur(img, (3, 3), 0)
    return img


def generate_plant_disease_dataset(
    train_per_class: int = 80,
    val_per_class: int = 20,
    test_per_class: int = 20,
    seed: int = 42,
) -> Path:
    rng = random.Random(seed)
    np_rng = np.random.default_rng(seed)

    splits = {
        "train": train_per_class,
        "val": val_per_class,
        "test": test_per_class,
    }
    for split, count in splits.items():
        for cls in DISEASE_CLASSES:
            cls_dir = PLANT_DISEASE_DIR / split / cls
            cls_dir.mkdir(parents=True, exist_ok=True)
            for idx in range(count):
                rgb = _draw_synthetic_leaf(cls, rng, np_rng)
                bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
                cv2.imwrite(str(cls_dir / f"{cls.lower()}_{split}_{idx:03d}.jpg"), bgr)
    return PLANT_DISEASE_DIR


if __name__ == "__main__":
    crop_path = generate_crop_dataset()
    disease_dir = generate_plant_disease_dataset()
    print(f"Generated synthetic crop dataset at: {crop_path}")
    print(f"Generated synthetic plant disease images at: {disease_dir}")
