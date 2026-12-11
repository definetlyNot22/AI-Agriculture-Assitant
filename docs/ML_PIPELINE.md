# Machine Learning Pipeline Documentation

## 1. Plant Disease Detection (MobileNetV2 Transfer Learning)
- **Script**: `backend/app/ml/train_disease_model.py`
- **Inference Module**: `backend/app/ml/disease_inference.py`
- **Architecture**:
  - Pretrained `MobileNetV2` (`weights="imagenet"`, `include_top=False`) with `224x224x3` input
  - Built-in data augmentation (`RandomFlip`, `RandomRotation(0.15)`, `RandomZoom(0.1)`)
  - `GlobalAveragePooling2D` -> `Dropout(0.3)` -> `Dense(128, relu)` -> `Dropout(0.2)` -> `Dense(num_classes, softmax)`
  - 6-epoch head training (`Adam(1e-3)`) + 4-epoch fine-tuning of top 20 layers (`Adam(1e-4)`) with `EarlyStopping`
- **Current Development Evaluation Results** (`trained_models/disease_model_metrics.json`, evaluated on 120 held-out test images from the clearly labeled `synthetic_development_dataset`):
  - **Test Accuracy**: `91.67%` (`0.9167`)
  - **Weighted Precision**: `0.9279`
  - **Weighted Recall**: `0.9167`
  - **Weighted F1-Score**: `0.9158`
  - **Classes (6)**: `Potato___Early_blight`, `Potato___healthy`, `Tomato___Bacterial_spot`, `Tomato___Early_blight`, `Tomato___Late_blight`, `Tomato___healthy`
- **Quality & Uncertainty Safeguards**:
  - Rejects non-JPG/JPEG/PNG or corrupted files (`backend/app/utils/image_utils.py`).
  - Evaluates Laplacian blur variance, brightness, resolution, and foliage pixel ratio.
  - Flags predictions as `is_uncertain = True` when top confidence `< 65%`, top-2 margin `< 18%`, or image quality fails.
  - Distinguishes model classification probability from real-world agronomic diagnosis.

## 2. Crop Recommendation (Random Forest Classifier)
- **Script**: `backend/app/ml/train_crop_model.py`
- **Inference Module**: `backend/app/ml/crop_inference.py`
- **Features**: `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`
- **Preprocessing**:
  - Drops rows with missing target labels and duplicates
  - Imputes missing numeric features via median `SimpleImputer` inside a scikit-learn `Pipeline`
  - Stratified 80/20 train/test split (`1760` train / `440` test)
- **Current Development Evaluation Results** (`trained_models/crop_model_metrics.json` on `synthetic_development_dataset` across 10 crops):
  - **Test Accuracy**: `96.14%` (`0.9614`)
  - **Weighted Precision**: `0.9631`
  - **Weighted Recall**: `0.9614`
  - **Weighted F1-Score**: `0.9619`
  - **Missing Values Imputed**: `N: 22`, `P: 22`, `ph: 22`, `rainfall: 22`

## 3. Replacing Synthetic Dev Data with Real Benchmark Datasets
To retrain on real-world datasets:
1. Place Kaggle's `Crop_recommendation.csv` at `datasets/crop_recommendation/Crop_recommendation.csv` and run:
   ```bash
   cd backend
   python -m app.ml.train_crop_model
   ```
2. Place PlantVillage `train/`, `val/`, `test/` folders inside `datasets/plant_disease/` and run:
   ```bash
   cd backend
   python -m app.ml.train_disease_model
   ```
