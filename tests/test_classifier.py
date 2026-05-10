import pytest
from unittest.mock import patch, MagicMock
from backend.modules.classifier import run
from backend.models.schemas import ClassifyRequest


def _mock_classify(severity: str, score: float = 0.9):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = (
        f'{{"severity": "{severity}", "confidence_score": {score}, "reasoning": "Test reason"}}'
    )
    return mock_resp


@patch("backend.modules.classifier.client")
def test_death_classification(mock_client):
    mock_client.chat.completions.create.return_value = _mock_classify("death")
    req = ClassifyRequest(text="Patient died after administration of the suspect drug.")
    result = run(req)
    assert result.severity == "death"
    assert result.priority_score == 1


@patch("backend.modules.classifier.client")
def test_hospitalisation_classification(mock_client):
    mock_client.chat.completions.create.return_value = _mock_classify("hospitalisation")
    req = ClassifyRequest(text="Patient was hospitalised due to adverse reaction.")
    result = run(req)
    assert result.severity == "hospitalisation"
    assert result.priority_score == 3


@patch("backend.modules.classifier.client")
def test_confidence_levels(mock_client):
    mock_client.chat.completions.create.return_value = _mock_classify("other", 0.5)
    req = ClassifyRequest(text="Mild nausea reported.")
    result = run(req)
    assert result.confidence == "low"


@patch("backend.modules.classifier.client")
def test_invalid_severity_fallback(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = '{"severity": "unknown_type", "confidence_score": 0.8, "reasoning": "?"}'
    mock_client.chat.completions.create.return_value = mock_resp
    req = ClassifyRequest(text="Some adverse event.")
    result = run(req)
    assert result.severity == "other"


@patch("backend.modules.classifier.client")
def test_no_duplicate_check(mock_client):
    mock_client.chat.completions.create.return_value = _mock_classify("other")
    req = ClassifyRequest(text="Adverse event.", check_duplicate=False)
    result = run(req)
    assert result.is_duplicate is False


@patch("backend.modules.classifier.client")
def test_large_text(mock_client):
    mock_client.chat.completions.create.return_value = _mock_classify("hospitalisation")
    large = "Patient had serious adverse event requiring hospitalisation. " * 100
    req = ClassifyRequest(text=large)
    result = run(req)
    assert result.processing_time_ms > 0
