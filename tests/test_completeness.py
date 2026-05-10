import pytest
from unittest.mock import patch, MagicMock
from backend.modules.completeness import check_completeness, compare_documents
from backend.models.schemas import CompletenessRequest, CompareRequest

FULL_SAE = """
patient age: 45 years
patient gender: male
suspect drug: metformin 500mg
batch number: XY2023-447
event description: severe lactic acidosis
onset date: 15/03/2024
outcome: hospitalised
causality assessment: probable
reporter name: Dr. Sharma
reporter contact: 9876543210
report date: 18/03/2024
"""


def test_complete_sae_report():
    req = CompletenessRequest(text=FULL_SAE, document_type="sae_report")
    result = check_completeness(req)
    assert result.completeness_score > 0.5
    assert result.total_fields == 11


def test_incomplete_sae_report():
    req = CompletenessRequest(text="Patient had adverse event.", document_type="sae_report")
    result = check_completeness(req)
    assert result.completeness_score < 0.5
    assert len(result.missing_fields) > 0


def test_clinical_application():
    text = "applicant name: PharmaCo\ndrug name: Aspirin\nindication: pain\ndosage form: tablet\nroute of administration: oral"
    req = CompletenessRequest(text=text, document_type="clinical_application")
    result = check_completeness(req)
    assert result.document_type == "clinical_application"
    assert result.present_fields >= 5


def test_empty_text():
    req = CompletenessRequest(text="", document_type="sae_report")
    result = check_completeness(req)
    assert result.completeness_score == 0.0
    assert result.present_fields == 0


@patch("backend.modules.completeness.client")
def test_compare_documents(mock_client):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = '{"substantive": [], "minor": [{"section": "dose", "description": "Changed dose", "significance": "minor"}]}'
    mock_client.chat.completions.create.return_value = mock_resp
    req = CompareRequest(
        version_a="Patient took 500mg Metformin daily.",
        version_b="Patient took 1000mg Metformin daily.",
        document_type="sae_report"
    )
    result = compare_documents(req)
    assert result.total_changes >= 0
    assert result.diff_html != ""
    assert 0.0 <= result.similarity_score <= 1.0
