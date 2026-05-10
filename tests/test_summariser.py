import pytest
from unittest.mock import patch, MagicMock
from backend.modules.summariser import run
from backend.models.schemas import SummariseRequest


def _mock_openai_response(content: str):
    mock_resp = MagicMock()
    mock_resp.choices[0].message.content = content
    return mock_resp


MOCK_SUMMARY = '{"summary": "This is a test summary.", "key_points": ["Point 1", "Point 2"], "action_items": []}'


@patch("backend.modules.summariser.client")
def test_checklist_summary(mock_client):
    mock_client.chat.completions.create.return_value = _mock_openai_response(MOCK_SUMMARY)
    req = SummariseRequest(text="Drug: Aspirin\nIndication: Pain", source_type="checklist")
    result = run(req)
    assert result.summary != ""
    assert result.source_type == "checklist"
    assert isinstance(result.key_points, list)


@patch("backend.modules.summariser.client")
def test_sae_summary(mock_client):
    mock_client.chat.completions.create.return_value = _mock_openai_response(MOCK_SUMMARY)
    req = SummariseRequest(text="Patient had adverse reaction to drug.", source_type="sae_narration")
    result = run(req)
    assert result.word_count > 0
    assert result.confidence in ["high", "medium", "low"]


@patch("backend.modules.summariser.client")
def test_meeting_transcript(mock_client):
    mock_action = '{"summary": "Meeting about SAE.", "key_points": ["Decision made"], "action_items": ["Follow up by Friday"]}'
    mock_client.chat.completions.create.return_value = _mock_openai_response(mock_action)
    req = SummariseRequest(text="Meeting transcript...", source_type="meeting_transcript")
    result = run(req)
    assert isinstance(result.action_items, list)


@patch("backend.modules.summariser.client")
def test_empty_text(mock_client):
    empty = '{"summary": "", "key_points": [], "action_items": []}'
    mock_client.chat.completions.create.return_value = _mock_openai_response(empty)
    req = SummariseRequest(text="", source_type="checklist")
    result = run(req)
    assert result.summary == ""


@patch("backend.modules.summariser.client")
def test_large_text(mock_client):
    mock_client.chat.completions.create.return_value = _mock_openai_response(MOCK_SUMMARY)
    large = "Regulatory information about drug submission. " * 200
    req = SummariseRequest(text=large, source_type="sae_narration")
    result = run(req)
    assert result.processing_time_ms > 0
