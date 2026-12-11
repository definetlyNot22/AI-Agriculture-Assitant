# System Architecture — Smart Agriculture Assistant

## Overview
Smart Agriculture Assistant follows a clean, modular 3-tier architecture separating the React SPA frontend, FastAPI REST API + ML inference layer, and relational MySQL database.

```
+-------------------------------------------------------------------+
|                     React.js + Tailwind CSS                       |
|  Landing | Auth | Dashboard | Disease | Crop | Weather | Chat     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + Multipart (JWT)
                                  v
+-------------------------------------------------------------------+
|                        FastAPI Backend                            |
|  +---------------+  +-------------------+  +-------------------+  |
|  | Auth & Users  |  | ML Inference      |  | External / RAG    |  |
|  | JWT + Bcrypt  |  | - MobileNetV2     |  | - Open-Meteo /    |  |
|  |               |  | - Random Forest   |  |   OpenWeatherMap  |  |
|  |               |  | - OpenCV Quality  |  | - TF-IDF RAG +    |  |
|  |               |  |                   |  |   Gemini / OpenAI |  |
|  +-------+-------+  +---------+---------+  +---------+---------+  |
|          |                    |                      |            |
|          +--------------------+----------------------+            |
|                               | SQLAlchemy ORM                    |
+-------------------------------+-----------------------------------+
                                v
+-------------------------------------------------------------------+
|                    MySQL 8.0 (Dev fallback: SQLite)               |
|  Users | Disease_Reports | Crop_Recommendations | Weather_Reports |
|  Chat_History                                                     |
+-------------------------------------------------------------------+
```

## Key Design Decisions

1. **Image Validation & Uncertainty Flagging**:
   - Uploaded leaf images pass MIME type, extension (`.jpg`, `.jpeg`, `.png`), size, and Pillow integrity checks before reaching TensorFlow.
   - OpenCV evaluates blur (Laplacian variance), brightness, resolution, and plant foliage pixel ratio.
   - Predictions with low confidence (`< 65%`), tight class margins (`< 18%`), or poor image clarity are flagged `is_uncertain = True` with explicit retake/extension-officer advice.
2. **Agronomic Guardrails**:
   - Crop Recommendation outputs ranked top-3 candidate probabilities alongside explicit disclaimers distinguishing dataset pattern matching from field-validated agronomic prescriptions.
3. **Zero Fabricated Weather or AI**:
   - Live weather uses Open-Meteo (default, keyless) or OpenWeatherMap (`OPENWEATHER_API_KEY`). If an API fails or location is invalid, the UI shows an unavailability alert without synthetic fallback numbers.
   - The RAG chatbot retrieves exact sections from `datasets/knowledge_base/*.md` via TF-IDF cosine similarity and synthesizes answers via Gemini/OpenAI only when an API key is configured.
4. **Relational Persistence**:
   - Every disease scan, crop recommendation, weather fetch, and chat interaction is tied via foreign key (`user_id`) to `Users` with `ON DELETE CASCADE`, powering user-specific analytics on the Farmer Dashboard and History pages.
