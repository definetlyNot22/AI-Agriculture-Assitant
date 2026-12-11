# Datasets Directory

## 1. Crop Recommendation Dataset (`datasets/crop_recommendation/`)
- **Expected columns**: `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`
- **Production / Benchmark Dataset**: Download the open Kaggle *Crop Recommendation Dataset* (`Crop_recommendation.csv`) and place it at:
  `datasets/crop_recommendation/Crop_recommendation.csv`
- **Development Synthetic Dataset**: If you want to test the full pipeline before downloading external datasets, run:
  ```bash
  python backend/app/ml/generate_synthetic_datasets.py
  ```
  This generates `datasets/crop_recommendation/synthetic_crop_data.csv` (clearly labeled as synthetic agronomic data for development/testing).

## 2. Plant Disease Image Dataset (`datasets/plant_disease/`)
- **Expected Directory Structure**:
  ```
  datasets/plant_disease/
    train/
      <class_name>/
        img1.jpg
    val/
      <class_name>/
        img2.jpg
    test/
      <class_name>/
        img3.jpg
  ```
- **Production / Benchmark Dataset**: Download *PlantVillage* (e.g., from Kaggle or Mendeley Data) and split into `train/`, `val/`, `test/` folders (70% / 15% / 15%).
- **Development Synthetic Dataset**: Running `generate_synthetic_datasets.py` generates a clearly labeled synthetic leaf image dataset across 6 classes (`Tomato___Early_blight`, `Tomato___Late_blight`, `Tomato___Bacterial_spot`, `Tomato___healthy`, `Potato___Early_blight`, `Potato___healthy`) so the MobileNetV2 training, evaluation, and inference pipeline can be trained and verified end-to-end immediately.

## 3. Agricultural Knowledge Base (`datasets/knowledge_base/`)
Contains curated, domain-reviewed Markdown guides used by the RAG Chatbot retriever:
- `crop_cultivation.md`
- `soil_management.md`
- `plant_diseases_ipm.md`
- `irrigation_water.md`
- `fertilizer_management.md`
- `seasonal_farming_practices.md`
