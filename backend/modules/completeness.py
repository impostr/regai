"""
Module 3: Completeness Assessment & Document Comparison
Two sub-features:
  a) Completeness check — verify all required fields present and consistent
  b) Document comparison — semantic + character-level diff between two versions
"""
import json
import time
import difflib

from openai import OpenAI
from backend.config import settings
from backend.models.schemas import (
    CompletenessRequest, CompletenessResponse,
    CompareRequest, CompareResponse,
    FieldStatus, ChangeSummary, ConfidenceLevel
)

client = OpenAI(api_key=settings.openai_api_key)

# Lazy-load embedder to avoid startup penalty
_embedder = None


def _get_embedder():
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer
        _embedder = SentenceTransformer("all-MiniLM-L6-v2")
    return _embedder


# ── Required fields per document type ────────────────────────────────────────
REQUIRED_FIELDS = {
    "clinical_application": [
        "applicant name", "drug name", "indication", "dosage form",
        "route of administration", "clinical trial phase", "sponsor name",
        "principal investigator", "ethics committee approval",
        "submission date", "regulatory reference number"
    ],
    "sae_report": [
        "patient age", "patient gender", "suspect drug", "batch number",
        "event description", "onset date", "outcome", "causality assessment",
        "reporter name", "reporter contact", "report date"
    ]
}


def check_completeness(req: CompletenessRequest) -> CompletenessResponse:
    t0 = time.time()
    text_lower = req.text.lower()
    required = REQUIRED_FIELDS.get(req.document_type, [])

    present = []
    missing = []
    inconsistent = []

    for field in required:
        if field in text_lower:
            present.append(FieldStatus(field_name=field, status="present"))
        else:
            missing.append(FieldStatus(
                field_name=field, status="missing",
                issue=f"Field '{field}' not found in document"
            ))

    if len(present) > 3:
        try:
            prompt = f"""
Review this {req.document_type.replace('_', ' ')} for logical inconsistencies.
For example: dates out of sequence, contradictory dosage information, mismatched names.
Return JSON: {{"inconsistencies": [{{"field": "...", "issue": "..."}}]}}

Document:
{req.text[:3000]}
"""
            resp = client.chat.completions.create(
                model=settings.openai_model,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.1, max_tokens=500
            )
            data = json.loads(resp.choices[0].message.content)
            for item in data.get("inconsistencies", []):
                inconsistent.append(FieldStatus(
                    field_name=item.get("field", "unknown"),
                    status="inconsistent",
                    issue=item.get("issue", "")
                ))
        except Exception:
            pass

    total = len(required)
    n_present = len(present)
    score = n_present / total if total > 0 else 0.0
    elapsed = (time.time() - t0) * 1000

    return CompletenessResponse(
        document_type=req.document_type,
        completeness_score=round(score, 3),
        total_fields=total,
        present_fields=n_present,
        missing_fields=missing,
        inconsistent_fields=inconsistent,
        confidence=ConfidenceLevel.HIGH if score > 0.7 else ConfidenceLevel.MEDIUM,
        processing_time_ms=round(elapsed, 1)
    )


def compare_documents(req: CompareRequest) -> CompareResponse:
    t0 = time.time()

    diff = difflib.HtmlDiff(wrapcolumn=80)
    diff_html = diff.make_table(
        req.version_a.splitlines(),
        req.version_b.splitlines(),
        fromdesc="Version A (original)",
        todesc="Version B (new)",
        context=True, numlines=3
    )

    try:
        from sentence_transformers import util
        embedder = _get_embedder()
        emb_a = embedder.encode(req.version_a, convert_to_tensor=True)
        emb_b = embedder.encode(req.version_b, convert_to_tensor=True)
        sim_score = float(util.cos_sim(emb_a, emb_b).item())
    except Exception:
        sim_score = 0.0

    substantive = []
    minor = []

    try:
        prompt = f"""
Compare these two versions of a {req.document_type.replace('_', ' ')} and identify
substantive regulatory changes (not formatting or minor wording).
Return JSON: {{
  "substantive": [{{"section": "...", "description": "...", "significance": "substantive"}}],
  "minor": [{{"section": "...", "description": "...", "significance": "minor"}}]
}}

VERSION A:
{req.version_a[:2000]}

VERSION B:
{req.version_b[:2000]}
"""
        resp = client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.1, max_tokens=800
        )
        data = json.loads(resp.choices[0].message.content)
        substantive = [
            ChangeSummary(change_type="modification", significance="substantive", **c)
            for c in data.get("substantive", [])
        ]
        minor = [
            ChangeSummary(change_type="modification", significance="minor", **c)
            for c in data.get("minor", [])
        ]
    except Exception:
        pass

    elapsed = (time.time() - t0) * 1000
    return CompareResponse(
        total_changes=len(substantive) + len(minor),
        substantive_changes=substantive,
        minor_changes=minor,
        similarity_score=round(sim_score, 4),
        diff_html=diff_html,
        confidence=ConfidenceLevel.HIGH,
        processing_time_ms=round(elapsed, 1)
    )
