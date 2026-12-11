"""Image validation and visual quality inspection utilities for leaf uploads."""

from io import BytesIO
from pathlib import Path
from typing import Dict, List, Tuple
import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


def validate_and_decode_image(
    file_bytes: bytes,
    filename: str,
    content_type: str | None,
) -> Tuple[np.ndarray, Dict[str, float | bool | List[str]]]:
    """
    Validate file extension, MIME type, size, and decode into RGB numpy array.
    Also evaluate blur, brightness, resolution, and foliage presence.
    """
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file extension '{ext or 'none'}'. Please upload a JPG, JPEG, or PNG image."
        )

    if content_type and content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise ValueError(
            f"Unsupported content type '{content_type}'. Only JPG, JPEG, and PNG images are accepted."
        )

    if not file_bytes:
        raise ValueError("Uploaded file is empty.")

    if len(file_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image size exceeds the 10 MB limit.")

    try:
        pil_img = Image.open(BytesIO(file_bytes))
        pil_img.verify()
        pil_img = Image.open(BytesIO(file_bytes)).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError(
            "Unable to decode image file. Please upload a valid, uncorrupted JPG or PNG photo."
        ) from exc

    rgb_array = np.array(pil_img, dtype=np.uint8)
    quality = assess_image_quality(rgb_array)
    return rgb_array, quality


def assess_image_quality(rgb_image: np.ndarray) -> Dict[str, float | bool | List[str]]:
    """
    Evaluate image sharpness, lighting, and resolution to detect unclear uploads.
    """
    height, width = rgb_image.shape[:2]
    gray = cv2.cvtColor(rgb_image, cv2.COLOR_RGB2GRAY)

    # Sharpness via Laplacian variance
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))

    # Estimate green/yellow-brown plant pixel fraction in HSV
    hsv = cv2.cvtColor(rgb_image, cv2.COLOR_RGB2HSV)
    # Hue in OpenCV HSV is [0, 179]; plant foliage spans roughly 15..95 (yellow-brown to green)
    foliage_mask = cv2.inRange(hsv, np.array([15, 25, 25]), np.array([95, 255, 255]))
    foliage_ratio = float(np.count_nonzero(foliage_mask)) / float(height * width)

    warnings: List[str] = []
    if width < 96 or height < 96:
        warnings.append(
            f"Low image resolution ({width}x{height}px). Capture a closer, higher-resolution leaf photo."
        )
    if laplacian_var < 45.0:
        warnings.append(
            "Image appears blurry or out of focus. Hold the camera steady in bright daylight."
        )
    if mean_brightness < 35.0:
        warnings.append("Image is too dark. Retake the photo in better natural light.")
    elif mean_brightness > 235.0:
        warnings.append("Image is overexposed/washed out. Avoid direct harsh glare.")
    if foliage_ratio < 0.08:
        warnings.append(
            "Very little plant foliage detected in frame. Center a single leaf against a plain background."
        )

    return {
        "width": width,
        "height": height,
        "blur_score": round(laplacian_var, 2),
        "brightness": round(mean_brightness, 2),
        "foliage_ratio": round(foliage_ratio, 3),
        "is_clear": len(warnings) == 0,
        "warnings": warnings,
    }
