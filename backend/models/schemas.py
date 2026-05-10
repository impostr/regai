from pydantic import BaseModel, Field
from typing import Optional, Literal
from enum import Enum


# ── Shared ───────────────────────────────────────────────────────────────────

class ConfidenceLevel(str, Enum):
    HIGH   = "high"
    MEDIUM = "medium"
    LOW    = "low"


# ── Module 1: Anonymisation ──────────────────────────────────────────────────

class AnonymiseRequest(BaseModel):
    text: str = Field(..., description="Raw input text to anonymise")
    mode: Literal["pseudonymise", "anonymise", "both"] = "both"


class PIIEntity(BaseModel):
    original: str
    token: str
    category: str
    start: int
    end: int


class AnonymiseResponse(BaseModel):
    pseudonymised_text: str
    anonymised_text: str
    entities_detected: list[PIIEntity]
    entity_count: int
    k_anonymity_estimate: int
    processing_time_ms: float
    confidence: ConfidenceLevel


# ── Module 2: Summarisation ──────────────────────────────────────────────────

class SummariseRequest(BaseModel):
    text: str
    source_type: Literal["checklist", "sae_narration", "meeting_transcript"]
    max_words: int = 200


class SummariseResponse(BaseModel):
    summary: str
    source_type: str
    key_points: list[str]
    action_items: list[str]
    word_count: int
    confidence: ConfidenceLevel
    processing_time_ms: float


# ── Module 3: Completeness & Comparison ─────────────────────────────────────

class CompletenessRequest(BaseModel):
    text: str
    document_type: Literal["clinical_application", "sae_report"]


class FieldStatus(BaseModel):
    field_name: str
    status: Literal["present", "missing", "inconsistent"]
    found_value: Optional[str] = None
    issue: Optional[str] = None


class CompareRequest(BaseModel):
    version_a: str
    version_b: str
    document_type: Literal["clinical_application", "sae_report"]


class ChangeSummary(BaseModel):
    change_type: Literal["addition", "deletion", "modification"]
    section: str
    description: str
    significance: Literal["substantive", "minor", "formatting"]


class CompletenessResponse(BaseModel):
    document_type: str
    completeness_score: float
    total_fields: int
    present_fields: int
    missing_fields: list[FieldStatus]
    inconsistent_fields: list[FieldStatus]
    confidence: ConfidenceLevel
    processing_time_ms: float


class CompareResponse(BaseModel):
    total_changes: int
    substantive_changes: list[ChangeSummary]
    minor_changes: list[ChangeSummary]
    similarity_score: float
    diff_html: str
    confidence: ConfidenceLevel
    processing_time_ms: float


# ── Module 4: Classification ─────────────────────────────────────────────────

class ClassifyRequest(BaseModel):
    text: str
    check_duplicate: bool = True
    existing_cases: Optional[list[str]] = None


class SeverityLevel(str, Enum):
    DEATH           = "death"
    DISABILITY      = "disability"
    HOSPITALISATION = "hospitalisation"
    OTHER           = "other"


class ClassifyResponse(BaseModel):
    severity: SeverityLevel
    confidence_score: float
    confidence: ConfidenceLevel
    reasoning: str
    is_duplicate: bool
    duplicate_similarity: Optional[float] = None
    priority_score: int
    processing_time_ms: float


# ── Module 5: Inspection Report Generation ───────────────────────────────────

class InspectRequest(BaseModel):
    raw_observations: str
    site_name: Optional[str] = None
    inspection_date: Optional[str] = None
    inspector_name: Optional[str] = None


class InspectResponse(BaseModel):
    formal_report: str
    observations_count: int
    critical_findings: list[str]
    recommendations: list[str]
    confidence: ConfidenceLevel
    processing_time_ms: float
