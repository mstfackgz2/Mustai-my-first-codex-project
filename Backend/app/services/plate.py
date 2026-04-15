from __future__ import annotations

import base64
from datetime import datetime
import os
import re
from typing import Any

import cv2
import numpy as np
from sqlalchemy.orm import Session
from ultralytics import YOLO

from app.model.Plate import PlateRecord

DEFAULT_BOUNDING_BOX = {
    "x": 0.18,
    "y": 0.5,
    "width": 0.48,
    "height": 0.16,
}

PLATE_PATTERN = re.compile(r"(\d{2})\s*([A-Z]{1,3})\s*(\d{2,4})")
_ocr_reader = None
_ocr_error: Exception | None = None
_detector = None
_detector_error: Exception | None = None


def _normalize_plate(plate: str) -> str:
    cleaned = re.sub(r"[^A-Z0-9]", " ", plate.strip().upper())
    compact = re.sub(r"\s+", " ", cleaned).strip()
    match = PLATE_PATTERN.search(compact.replace(" ", ""))
    if match:
        return f"{match.group(1)} {match.group(2)} {match.group(3)}"
    return compact


def _timestamp_now() -> str:
    return datetime.now().strftime("%d %B %Y, %H:%M")


def _load_reader():
    global _ocr_reader, _ocr_error

    if _ocr_reader is not None:
        return _ocr_reader

    if _ocr_error is not None:
        return None

    try:
        import easyocr

        _ocr_reader = easyocr.Reader(["en"], gpu=False, verbose=False)
    except Exception as exc:  # pragma: no cover
        _ocr_error = exc
        return None

    return _ocr_reader


def _resolve_model_path() -> str | None:
    configured_path = os.getenv("PLATE_MODEL_PATH", "").strip()
    candidates = [
        configured_path,
        os.path.join(os.getcwd(), "plate.pt"),
        os.path.join(os.path.dirname(__file__), "plate.pt"),
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "plate.pt")),
    ]

    for candidate in candidates:
        if candidate and os.path.exists(candidate):
            return candidate

    return None


def _load_detector():
    global _detector, _detector_error

    if _detector is not None:
        return _detector

    if _detector_error is not None:
        return None

    model_path = _resolve_model_path()
    if not model_path:
        _detector_error = FileNotFoundError("plate model file not found")
        return None

    try:
        _detector = YOLO(model_path)
    except Exception as exc:  # pragma: no cover
        _detector_error = exc
        return None

    return _detector


def _decode_image(image_data: str | None) -> np.ndarray | None:
    if not image_data:
        return None

    encoded_part = image_data.split(",", 1)[-1]
    image_bytes = base64.b64decode(encoded_part)
    np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    return image


def _normalize_box(points: list[list[float]], image: np.ndarray) -> dict[str, float]:
    image_height, image_width = image.shape[:2]
    xs = [float(point[0]) for point in points]
    ys = [float(point[1]) for point in points]

    min_x = max(0.0, min(xs))
    min_y = max(0.0, min(ys))
    max_x = min(float(image_width), max(xs))
    max_y = min(float(image_height), max(ys))

    return {
        "x": round(min_x / image_width, 4),
        "y": round(min_y / image_height, 4),
        "width": round((max_x - min_x) / image_width, 4),
        "height": round((max_y - min_y) / image_height, 4),
    }


def _denormalize_box(box: dict[str, float], image: np.ndarray) -> tuple[int, int, int, int]:
    image_height, image_width = image.shape[:2]
    x1 = int(max(0, round(box["x"] * image_width)))
    y1 = int(max(0, round(box["y"] * image_height)))
    x2 = int(min(image_width, round((box["x"] + box["width"]) * image_width)))
    y2 = int(min(image_height, round((box["y"] + box["height"]) * image_height)))
    return x1, y1, x2, y2


def _fallback_bounding_box(image: np.ndarray) -> dict[str, float]:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.bilateralFilter(gray, 11, 17, 17)
    edges = cv2.Canny(blurred, 30, 200)
    contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    image_height, image_width = image.shape[:2]

    candidates: list[tuple[float, dict[str, float]]] = []
    for contour in contours[:40]:
        x, y, w, h = cv2.boundingRect(contour)
        if w <= 0 or h <= 0:
            continue

        ratio = w / h
        area = w * h
        if ratio < 2.0 or ratio > 6.5:
            continue
        if area < (image_width * image_height) * 0.01:
            continue

        score = area * min(ratio, 6.5)
        candidates.append(
            (
                score,
                {
                    "x": round(x / image_width, 4),
                    "y": round(y / image_height, 4),
                    "width": round(w / image_width, 4),
                    "height": round(h / image_height, 4),
                },
            )
        )

    if not candidates:
        return DEFAULT_BOUNDING_BOX

    return max(candidates, key=lambda item: item[0])[1]


def _model_bounding_box(image: np.ndarray) -> dict[str, float] | None:
    detector = _load_detector()
    if detector is None:
        return None

    results = detector.predict(image, verbose=False)
    if not results:
        return None

    boxes = results[0].boxes
    if boxes is None or len(boxes) == 0:
        return None

    image_height, image_width = image.shape[:2]
    best_index = int(np.argmax(boxes.conf.cpu().numpy()))
    x1, y1, x2, y2 = boxes.xyxy[best_index].cpu().numpy().tolist()

    return {
        "x": round(max(0.0, x1) / image_width, 4),
        "y": round(max(0.0, y1) / image_height, 4),
        "width": round((min(float(image_width), x2) - max(0.0, x1)) / image_width, 4),
        "height": round((min(float(image_height), y2) - max(0.0, y1)) / image_height, 4),
    }


def _box_area(box: dict[str, float]) -> float:
    return box["width"] * box["height"]


def _merge_points(groups: list[list[list[float]]]) -> list[list[float]]:
    xs = [float(point[0]) for group in groups for point in group]
    ys = [float(point[1]) for group in groups for point in group]
    return [
        [min(xs), min(ys)],
        [max(xs), min(ys)],
        [max(xs), max(ys)],
        [min(xs), max(ys)],
    ]


def _pick_plate_text(ocr_results: list[list[Any]]) -> tuple[str | None, list[list[float]] | None, float]:
    best_plate: str | None = None
    best_box: list[list[float]] | None = None
    best_confidence = 0.0

    for item in ocr_results:
        points, text, confidence = item
        compact_text = _normalize_plate(str(text).replace("-", " ").replace("_", " "))
        match = PLATE_PATTERN.search(compact_text)
        if match and confidence > best_confidence:
            best_plate = _normalize_plate(match.group(0))
            best_confidence = float(confidence)
            best_box = points

    if best_plate is not None and best_box is not None:
        return best_plate, best_box, best_confidence

    sorted_results = sorted(ocr_results, key=lambda item: min(point[0] for point in item[0]))
    joined_text = _normalize_plate(" ".join(str(item[1]) for item in sorted_results))
    match = PLATE_PATTERN.search(joined_text)
    if match:
        merged_points = _merge_points([item[0] for item in sorted_results])
        return _normalize_plate(match.group(0)), merged_points, 0.64

    return None, None, 0.0


def _prepare_ocr_variants(image: np.ndarray) -> list[np.ndarray]:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    enlarged = cv2.resize(gray, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    normalized = cv2.normalize(enlarged, None, 0, 255, cv2.NORM_MINMAX)
    bilateral = cv2.bilateralFilter(normalized, 7, 50, 50)
    threshold = cv2.adaptiveThreshold(
        bilateral,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        7,
    )
    otsu = cv2.threshold(bilateral, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    inverted = cv2.bitwise_not(otsu)
    return [image, enlarged, bilateral, threshold, otsu, inverted]


def _ocr_plate_from_crop(
    reader: Any,
    crop: np.ndarray,
) -> tuple[str | None, float]:
    best_plate: str | None = None
    best_confidence = 0.0

    for variant in _prepare_ocr_variants(crop):
      results = reader.readtext(
          variant,
          detail=1,
          paragraph=False,
          allowlist="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      )
      detected_plate, _, ocr_confidence = _pick_plate_text(results)
      if detected_plate and ocr_confidence > best_confidence:
          best_plate = detected_plate
          best_confidence = float(ocr_confidence)

    return best_plate, best_confidence


def list_records(db: Session, skip: int = 0, limit: int = 50):
    return db.query(PlateRecord).order_by(PlateRecord.id.desc()).offset(skip).limit(limit).all()


def get_record_by_id(db: Session, record_id: int):
    return db.query(PlateRecord).filter(PlateRecord.id == record_id).first()


def create_record(
    db: Session,
    *,
    plate: str,
    owner: str,
    location: str,
    status: str,
    note: str,
    image_name: str | None,
    image_data: str | None,
    confidence: float,
):
    record = PlateRecord(
        plate=_normalize_plate(plate),
        owner=owner.strip(),
        location=location.strip(),
        status=status.strip(),
        note=note.strip(),
        image_name=image_name,
        image_data=image_data,
        confidence=confidence,
        timestamp=_timestamp_now(),
    )

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_record(
    db: Session,
    *,
    record_id: int,
    plate: str,
    owner: str,
    location: str,
    status: str,
    note: str,
    image_name: str | None,
    image_data: str | None,
    confidence: float,
):
    record = get_record_by_id(db, record_id)
    if record is None:
        return None

    record.plate = _normalize_plate(plate)
    record.owner = owner.strip()
    record.location = location.strip()
    record.status = status.strip()
    record.note = note.strip()
    record.image_name = image_name
    record.image_data = image_data
    record.confidence = confidence
    record.timestamp = _timestamp_now()

    db.commit()
    db.refresh(record)
    return record


def delete_record(db: Session, record_id: int):
    record = get_record_by_id(db, record_id)
    if record is None:
        return None

    db.delete(record)
    db.commit()
    return record


def detect_plate(image_data: str | None, image_name: str | None, plate_hint: str | None):
    plate = _normalize_plate(plate_hint or "")
    image = _decode_image(image_data)
    if image is None:
        return {
            "plate": plate,
            "confidence": 0.0,
            "bounding_box": DEFAULT_BOUNDING_BOX,
            "image_name": image_name,
            "detector_source": "none",
        }

    model_box = _model_bounding_box(image)
    detected_box = model_box or _fallback_bounding_box(image)
    detector_source = "yolo" if model_box else "fallback"
    confidence = 0.42

    reader = _load_reader()
    if reader is not None:
        x1, y1, x2, y2 = _denormalize_box(detected_box, image)
        padding_x = max(8, int((x2 - x1) * 0.08))
        padding_y = max(8, int((y2 - y1) * 0.2))
        crop = image[
            max(0, y1 - padding_y):min(image.shape[0], y2 + padding_y),
            max(0, x1 - padding_x):min(image.shape[1], x2 + padding_x),
        ]

        if crop.size > 0:
            detected_plate, ocr_confidence = _ocr_plate_from_crop(reader, crop)
            if detected_plate:
                plate = detected_plate
                confidence = max(confidence, ocr_confidence)

    if not plate:
        confidence = 0.0

    return {
        "plate": plate,
        "confidence": round(float(confidence), 4),
        "bounding_box": detected_box,
        "image_name": image_name,
        "detector_source": detector_source,
    }


def seed_records(db: Session):
    if db.query(PlateRecord).count() > 0:
        return

    seed_items = [
        {
            "plate": "34 ABC 482",
            "owner": "MustAI Lojistik",
            "location": "Ana Giris",
            "status": "Onaylandi",
            "note": "Bariyer otomatik acildi.",
            "image_name": "ornek-giris-kaydi.jpg",
            "image_data": None,
            "confidence": 0.98,
        },
        {
            "plate": "06 TX 610",
            "owner": "Ziyaretci",
            "location": "Acik Otopark B2",
            "status": "Incelemede",
            "note": "Kirli plaka, operator dogruladi.",
            "image_name": "ziyaretci-kaydi.jpg",
            "image_data": None,
            "confidence": 0.91,
        },
        {
            "plate": "35 KRA 77",
            "owner": "Denetim Birimi",
            "location": "Yukleme Rampasi",
            "status": "Kara Liste",
            "note": "Guvenlik ekibine bildirim gonderildi.",
            "image_name": "rampa-kaydi.jpg",
            "image_data": None,
            "confidence": 0.95,
        },
    ]

    for item in seed_items:
        create_record(db, **item)
