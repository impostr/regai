import pytest
from unittest.mock import patch, MagicMock
from backend.modules.inspection import run
from backend.models.schemas import InspectRequest

MOCK_REPORT = """{
  "formal_report": "CDSCO INSPECTION REPORT\\n\\n1. EXECUTIVE SUMMARY\\nInspection conducted at Sunrise Pharmaceuticals.\\n\\n2. OBSERVATIONS\\n1. Cold storage temperature logs not maintained (Critical).\\n2. Batch records incomplete (Major).\\n\\n3. CONCLUSION\\nImmediate corrective action required.",
  "observations_count": 4,
  "critical_findings": ["Temperature logs not maintained for 2 months", "Water system validation expired"],
  "recommendations": ["Immediate corrective action for cold storage", "Renew water system validation certificates"]
}"""


@patch("backend.modules.inspection.client")
def test_basic_inspection(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = MOCK_REPORT
    mock_client.chat.completions.create.return_value = mock_resp
    req = InspectRequest(
        raw_observations="Temperature logs missing. Batch records incomplete.",
        site_name="Test Pharma",
        inspection_date="2024-04-05",
        inspector_name="Mr. Inspector"
    )
    result = run(req)
    assert len(result.formal_report) > 100
    assert result.observations_count > 0
    assert isinstance(result.critical_findings, list)
    assert isinstance(result.recommendations, list)


@patch("backend.modules.inspection.client")
def test_without_metadata(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = MOCK_REPORT
    mock_client.chat.completions.create.return_value = mock_resp
    req = InspectRequest(raw_observations="Minor issues found in documentation.")
    result = run(req)
    assert result.formal_report != ""


@patch("backend.modules.inspection.client")
def test_confidence_high(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = MOCK_REPORT
    mock_client.chat.completions.create.return_value = mock_resp
    req = InspectRequest(raw_observations="Multiple observations noted during inspection.")
    result = run(req)
    assert result.confidence == "high"


@patch("backend.modules.inspection.client")
def test_empty_observations(mock_client):
    empty_report = '{"formal_report": "No observations.", "observations_count": 0, "critical_findings": [], "recommendations": []}'
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = empty_report
    mock_client.chat.completions.create.return_value = mock_resp
    req = InspectRequest(raw_observations="")
    result = run(req)
    assert result.observations_count == 0


@patch("backend.modules.inspection.client")
def test_large_observations(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = MOCK_REPORT
    mock_client.chat.completions.create.return_value = mock_resp
    large_obs = "Observation noted. " * 500
    req = InspectRequest(raw_observations=large_obs)
    result = run(req)
    assert result.processing_time_ms > 0
