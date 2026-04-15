from __future__ import annotations

from sqlalchemy.orm import Session

from app.model.Text import Text

MODEL_NAME = "savasy/bert-base-turkish-sentiment-cased"
_tokenizer = None
_model = None
_model_error: Exception | None = None


def _load_model() -> tuple[object | None, object | None]:
    global _tokenizer, _model, _model_error

    if _tokenizer is not None and _model is not None:
        return _tokenizer, _model

    if _model_error is not None:
        return None, None

    try:
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer

        _tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        _model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
        _model.eval()
    except Exception as exc:  # pragma: no cover - fallback path
        _model_error = exc
        return None, None

    return _tokenizer, _model


def _heuristic_sentiment(text: str) -> dict[str, float | str]:
    normalized = text.lower()
    positive_words = ("iyi", "harika", "super", "memnun", "basarili", "guvenli")
    negative_words = ("kotu", "berbat", "hata", "sorun", "tehlike", "gecikme")

    positive_score = sum(1 for word in positive_words if word in normalized)
    negative_score = sum(1 for word in negative_words if word in normalized)

    if positive_score > negative_score:
        return {"sentiment": "positive", "score": 0.74}
    if negative_score > positive_score:
        return {"sentiment": "negative", "score": 0.74}

    return {"sentiment": "neutral", "score": 0.51}


def update_text(db: Session, text_id: int, text: str):
    text_record = get_text_by_id(db=db, text_id=text_id)
    if text_record is None:
        return None

    analysis = analyze_text(text)
    text_record.text = text
    text_record.label = str(analysis["sentiment"])

    db.commit()
    db.refresh(text_record)
    return text_record


def get_text(db: Session, skip: int = 0, limit: int = 100):
    return db.query(Text).order_by(Text.id.desc()).offset(skip).limit(limit).all()


def get_text_by_id(db: Session, text_id: int):
    return db.query(Text).filter(Text.id == text_id).first()


def remove_text(db: Session, text_id: int):
    text_record = get_text_by_id(db=db, text_id=text_id)
    if text_record is None:
        return None

    db.delete(text_record)
    db.commit()
    return text_record


def analyze_text(text: str):
    tokenizer, model = _load_model()
    if tokenizer is None or model is None:
        return _heuristic_sentiment(text)

    import torch

    encoded = tokenizer(text, return_tensors="pt", truncation=True, padding=True)

    with torch.no_grad():
        outputs = model(**encoded)
        probabilities = torch.nn.functional.softmax(outputs.logits, dim=-1)[0]

    predicted_index = int(torch.argmax(probabilities).item())
    score = float(probabilities[predicted_index].item())
    sentiment = str(model.config.id2label[predicted_index])

    return {
        "sentiment": sentiment,
        "score": score,
    }


def create_text(db: Session, text: str):
    analysis = analyze_text(text)
    text_record = Text(text=text, label=str(analysis["sentiment"]))

    db.add(text_record)
    db.commit()
    db.refresh(text_record)
    return text_record
