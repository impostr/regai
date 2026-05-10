"""
Module 4: Severity Classification & Duplicate Detection
Uses GPT-4 for classification + sentence-transformers for duplicate detection.
Stage 2 upgrade: swap GPT-4 for fine-tuned RoBERTa on CDSCO-provided data.
"""
import json
import time

from openai import OpenAI
from backend.config import settings
from backend.models.schemas import (
    ClassifyRequest, ClassifyResponse, SeverityLevel, ConfidenceLevel
)

client = OpenAI(api_key=settings.openai_api_key)

_embedder = None


def _get_embedder():
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer
        _embedder = SentenceTransformer("all-MiniLM-L6-v2")
    return _embedder


_CLASSIFY_PROMPT = """
You are a CDSCO pharmacovigilance officer. Classify this SAE (Serious Adverse Event) report.

Severity categories (WHO-UMC definitions):
- death: patient died as a result of the adverse event
- disability: resulted in significant, persistent or permanent disability
- hospitalisation: required or prolonged hospitalisation
- other: medically significant but does not meet above criteria

Return JSON only:
{
  "severity": "<death|disability|hospitalisation|other>",
  "confidence_score": <0.0-1.0>,
  "reasoning": "<one sentence explanation>"
}

SAE Report:
"""

_PRIORITY = {
    SeverityLevel.DEATH:           1,
    SeverityLevel.DISABILITY:      2,
    SeverityLevel.HOSPITALISATION: 3,
    SeverityLevel.OTHER:           4,
}

_DUP_THRESHOLD = 0.92


def run(req: ClassifyRequest) -> ClassifyResponse:
    t0 = time.time()

    # ── Classification (Stage 2: replace with fine-tuned RoBERTa) ────────────
    severity = SeverityLevel.OTHER
    conf_score = 0.7
    reasoning = ""

    try:
        resp = client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": _CLASSIFY_PROMPT + req.text[:3000]}],
            response_format={"type": "json_object"},
            temperature=0.0, max_tokens=200
        )
        data = json.loads(resp.choices[0].message.content)
        severity_str = data.get("severity", "other").lower()
        try:
            severity = SeverityLevel(severity_str)
        except ValueError:
            severity = SeverityLevel.OTHER
        conf_score = float(data.get("confidence_score", 0.7))
        reasoning  = data.get("reasoning", "")
    except Exception as e:
        reasoning = f"Classification failed: {str(e)}"

    if conf_score >= 0.85:
        conf_level = ConfidenceLevel.HIGH
    elif conf_score >= 0.65:
        conf_level = ConfidenceLevel.MEDIUM
    else:
        conf_level = ConfidenceLevel.LOW

    # ── Duplicate detection ───────────────────────────────────────────────────
    is_dup = False
    dup_sim = None

    if req.check_duplicate and req.existing_cases:
        try:
            from sentence_transformers import util
            embedder = _get_embedder()
            query_emb = embedder.encode(req.text, convert_to_tensor=True)
            for existing in req.existing_cases:
                existing_emb = embedder.encode(existing, convert_to_tensor=True)
                sim = float(util.cos_sim(query_emb, existing_emb).item())
                if sim >= _DUP_THRESHOLD:
                    is_dup = True
                    dup_sim = round(sim, 4)
                    break
        except Exception:
            pass

    elapsed = (time.time() - t0) * 1000
    return ClassifyResponse(
        severity=severity,
        confidence_score=round(conf_score, 4),
        confidence=conf_level,
        reasoning=reasoning,
        is_duplicate=is_dup,
        duplicate_similarity=dup_sim,
        priority_score=_PRIORITY[severity],
        processing_time_ms=round(elapsed, 1)
    )
