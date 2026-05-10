"""
Module 2: Document Summarisation
Three source types handled with different strategies:
  - checklist          : extractive using GPT-4 with structured output
  - sae_narration      : abstractive using GPT-4
  - meeting_transcript : abstractive + action items extraction
"""
import json
import time

from openai import OpenAI
from backend.config import settings
from backend.models.schemas import SummariseRequest, SummariseResponse, ConfidenceLevel

client = OpenAI(api_key=settings.openai_api_key)

_SYSTEM_PROMPTS = {
    "checklist": """
You are a CDSCO regulatory document analyst. Given application checklist data,
extract and summarise the key regulatory information in a concise structured format.
Output JSON with these exact keys:
{
  "summary": "<2-3 sentence overview>",
  "key_points": ["<point 1>", "<point 2>", ...],
  "action_items": []
}
Be precise. Do not add information not present in the source.
""",
    "sae_narration": """
You are a pharmacovigilance specialist. Given a Serious Adverse Event (SAE) case narration,
produce a concise standardised summary for CDSCO reviewer consumption.
Output JSON with these exact keys:
{
  "summary": "<clear narrative summary of the SAE>",
  "key_points": ["<drug involved>", "<patient profile>", "<event>", "<outcome>", "<causality>"],
  "action_items": []
}
""",
    "meeting_transcript": """
You are a regulatory affairs secretary. Given a meeting transcript or audio transcription,
extract key decisions, action items, and next steps.
Output JSON with these exact keys:
{
  "summary": "<2-3 sentence overview of the meeting>",
  "key_points": ["<key decision 1>", "<key decision 2>", ...],
  "action_items": ["<action> — Owner: <name/role> — Deadline: <date if mentioned>", ...]
}
"""
}


def run(req: SummariseRequest) -> SummariseResponse:
    t0 = time.time()
    system_prompt = _SYSTEM_PROMPTS[req.source_type]
    user_prompt = (
        f"Source document ({req.source_type}):\n\n{req.text}\n\n"
        f"Max summary length: {req.max_words} words."
    )

    try:
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user",   "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
            max_tokens=1000
        )
        result = json.loads(response.choices[0].message.content)
    except Exception as e:
        result = {
            "summary": f"Error during summarisation: {str(e)}",
            "key_points": [],
            "action_items": []
        }

    summary   = result.get("summary", "")
    key_pts   = result.get("key_points", [])
    actions   = result.get("action_items", [])

    elapsed = (time.time() - t0) * 1000
    wc = len(summary.split())
    confidence = ConfidenceLevel.HIGH if wc > 20 else ConfidenceLevel.MEDIUM

    return SummariseResponse(
        summary=summary,
        source_type=req.source_type,
        key_points=key_pts,
        action_items=actions,
        word_count=wc,
        confidence=confidence,
        processing_time_ms=round(elapsed, 1)
    )
