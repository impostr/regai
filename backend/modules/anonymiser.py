"""
Module 1: PII/PHI Anonymisation
Two-step pipeline:
  Step 1 — Pseudonymisation: replace PII with deterministic tokens (keyed hash)
  Step 2 — Irreversible anonymisation: generalise ages, blur locations
"""
import re
import hashlib
import time

from backend.config import settings
from backend.models.schemas import AnonymiseResponse, AnonymiseRequest, PIIEntity, ConfidenceLevel

# Load spaCy model once at import time
try:
    import spacy
    try:
        _nlp = spacy.load("en_core_web_lg")
    except OSError:
        _nlp = spacy.load("en_core_web_sm")
except Exception:
    _nlp = None

# ── Regex patterns for Indian PII ────────────────────────────────────────────
_PATTERNS = {
    "AADHAAR": r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b",
    "PAN":     r"\b[A-Z]{5}\d{4}[A-Z]\b",
    "PHONE":   r"\b(?:\+91[\s-]?)?\d{10}\b",
    "EMAIL":   r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b",
    "DATE":    r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b",
    "AGE":     r"\b(\d{1,3})\s*(?:year[s]?[\s-]?old|y/o|yrs?)\b",
}

_counters: dict[str, int] = {}


def _make_token(category: str, value: str) -> str:
    salted = f"{settings.anonymisation_salt}:{category}:{value}"
    digest = hashlib.sha256(salted.encode()).hexdigest()[:6].upper()
    _counters[category] = _counters.get(category, 0) + 1
    return f"{category}_{digest}"


def _generalise_age(match: re.Match) -> str:
    age = int(match.group(1))
    if age < 18:  return "[MINOR]"
    if age < 30:  return "[AGE_18-29]"
    if age < 45:  return "[AGE_30-44]"
    if age < 60:  return "[AGE_45-59]"
    return "[AGE_60+]"


def run(req: AnonymiseRequest) -> AnonymiseResponse:
    t0 = time.time()
    text = req.text
    entities: list[PIIEntity] = []

    if not text.strip():
        elapsed = (time.time() - t0) * 1000
        return AnonymiseResponse(
            pseudonymised_text=text,
            anonymised_text=text,
            entities_detected=[],
            entity_count=0,
            k_anonymity_estimate=5,
            processing_time_ms=round(elapsed, 1),
            confidence=ConfidenceLevel.MEDIUM
        )

    # ── Step 1: Pseudonymisation ──────────────────────────────────────────────
    for category, pattern in _PATTERNS.items():
        if category == "AGE":
            continue
        for m in re.finditer(pattern, text, flags=re.IGNORECASE):
            token = _make_token(category, m.group())
            entities.append(PIIEntity(
                original=m.group(), token=token,
                category=category, start=m.start(), end=m.end()
            ))

    if _nlp is not None:
        doc = _nlp(text)
        for ent in doc.ents:
            if ent.label_ in ("PERSON", "ORG", "GPE", "LOC"):
                token = _make_token(ent.label_, ent.text)
                entities.append(PIIEntity(
                    original=ent.text, token=token,
                    category=ent.label_, start=ent.start_char, end=ent.end_char
                ))

    pseudo_text = text
    for ent in sorted(entities, key=lambda e: e.start, reverse=True):
        pseudo_text = pseudo_text[:ent.start] + ent.token + pseudo_text[ent.end:]

    # ── Step 2: Irreversible anonymisation ───────────────────────────────────
    anon_text = pseudo_text
    anon_text = re.sub(_PATTERNS["AGE"], _generalise_age, anon_text, flags=re.IGNORECASE)
    anon_text = re.sub(
        r"\b(?:near|at|in)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b",
        "[LOCATION]", anon_text
    )

    elapsed = (time.time() - t0) * 1000
    n = len(entities)
    confidence = ConfidenceLevel.HIGH if n > 0 else ConfidenceLevel.MEDIUM

    return AnonymiseResponse(
        pseudonymised_text=pseudo_text,
        anonymised_text=anon_text,
        entities_detected=entities,
        entity_count=n,
        k_anonymity_estimate=max(2, 5 - n // 10),
        processing_time_ms=round(elapsed, 1),
        confidence=confidence
    )
