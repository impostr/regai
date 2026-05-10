import pytest
from backend.modules.anonymiser import run
from backend.models.schemas import AnonymiseRequest


def test_detects_aadhaar():
    req = AnonymiseRequest(text="Patient Aadhaar: 1234 5678 9012", mode="both")
    result = run(req)
    assert result.entity_count >= 1
    assert "1234 5678 9012" not in result.anonymised_text


def test_detects_email():
    req = AnonymiseRequest(text="Contact: doctor@hospital.com", mode="both")
    result = run(req)
    assert "doctor@hospital.com" not in result.anonymised_text


def test_age_generalisation():
    req = AnonymiseRequest(text="Patient is 45 years old", mode="both")
    result = run(req)
    assert "[AGE_" in result.anonymised_text


def test_detects_phone():
    req = AnonymiseRequest(text="Call us at 9876543210", mode="both")
    result = run(req)
    assert "9876543210" not in result.anonymised_text


def test_empty_text():
    req = AnonymiseRequest(text="", mode="both")
    result = run(req)
    assert result.entity_count == 0


def test_large_text():
    large_text = "Dr. John Smith can be reached at john@clinic.com. " * 100
    req = AnonymiseRequest(text=large_text, mode="both")
    result = run(req)
    assert result.entity_count >= 1
    assert result.processing_time_ms > 0


def test_no_pii():
    req = AnonymiseRequest(text="The regulatory dossier has been submitted for review.", mode="both")
    result = run(req)
    assert result.pseudonymised_text is not None
    assert result.anonymised_text is not None


def test_pseudonymise_only():
    req = AnonymiseRequest(text="Email: test@example.com", mode="pseudonymise")
    result = run(req)
    assert "test@example.com" not in result.pseudonymised_text
