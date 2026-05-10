"""
Module 5: Inspection Report Generation
Converts raw / handwritten / OCR-extracted inspection observations
into a formal CDSCO-standard inspection report.
"""
import json
import time

from openai import OpenAI
from backend.config import settings
from backend.models.schemas import InspectRequest, InspectResponse, ConfidenceLevel

client = OpenAI(api_key=settings.openai_api_key)

_SYSTEM_PROMPT = """
You are a CDSCO senior drug inspector. Convert raw inspection observations into a
formal, standardised inspection report conforming to CDSCO GMP inspection format.

Structure the output as a professional report with:
1. Inspection header (site, date, inspector — use provided values or placeholders)
2. Executive summary
3. Numbered observations (each with: observation, classification [Critical/Major/Minor], regulatory reference)
4. Critical findings summary
5. Recommendations for the inspected site
6. Conclusion

Return JSON with these exact keys:
{
  "formal_report": "<full formatted report text>",
  "observations_count": <integer>,
  "critical_findings": ["<finding 1>", ...],
  "recommendations": ["<recommendation 1>", ...]
}

Be professional. Use regulatory language. Do not fabricate observations not present in input.
"""


def run(req: InspectRequest) -> InspectResponse:
    t0 = time.time()

    context = f"""
Site name: {req.site_name or 'Not specified'}
Inspection date: {req.inspection_date or 'Not specified'}
Inspector: {req.inspector_name or 'Not specified'}

Raw observations:
{req.raw_observations}
"""

    report = ""
    critical = []
    recs = []
    obs_cnt = 0

    try:
        resp = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user",   "content": context}
            ],
            response_format={"type": "json_object"},
            temperature=0.2, max_tokens=2000
        )
        data = json.loads(resp.choices[0].message.content)
        report   = data.get("formal_report", "")
        critical = data.get("critical_findings", [])
        recs     = data.get("recommendations", [])
        obs_cnt  = data.get("observations_count", len(req.raw_observations.split("\n")))
    except Exception as e:
        report = f"Error generating report: {str(e)}"
        obs_cnt = len(req.raw_observations.split("\n"))

    elapsed = (time.time() - t0) * 1000
    confidence = ConfidenceLevel.HIGH if len(report) > 200 else ConfidenceLevel.MEDIUM

    return InspectResponse(
        formal_report=report,
        observations_count=obs_cnt,
        critical_findings=critical,
        recommendations=recs,
        confidence=confidence,
        processing_time_ms=round(elapsed, 1)
    )
