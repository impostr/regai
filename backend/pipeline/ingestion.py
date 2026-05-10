"""
Document ingestion & routing layer.
Validates file size, detects type, and dispatches to correct preprocessor.
"""
import os
from backend.config import settings
from backend.pipeline.preprocessor import extract_text, normalise


def ingest(file_bytes: bytes, filename: str) -> str:
    """Validate, extract, and normalise document content."""
    size_mb = len(file_bytes) / (1024 * 1024)
    if size_mb > settings.max_file_size_mb:
        raise ValueError(
            f"File size {size_mb:.1f} MB exceeds limit of {settings.max_file_size_mb} MB"
        )

    raw_text = extract_text(file_bytes, filename)
    return normalise(raw_text)
