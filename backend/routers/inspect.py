from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.modules import inspection
from backend.models.schemas import InspectRequest, InspectResponse
from backend.pipeline.preprocessor import extract_text, normalise
from backend.utils.audit_logger import log_event

router = APIRouter(tags=["Inspection"])


@router.post("/inspect", response_model=InspectResponse)
async def generate_inspection_report(request: InspectRequest):
    """Generate a formal CDSCO inspection report from raw observations."""
    try:
        result = inspection.run(request)
        log_event("inspect", {
            "observations_count": result.observations_count,
            "critical_findings_count": len(result.critical_findings)
        })
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/inspect/file", response_model=InspectResponse)
async def inspect_file(
    file: UploadFile = File(...),
    site_name: str = None,
    inspection_date: str = None,
    inspector_name: str = None
):
    """Upload a file (handwritten notes, OCR image, TXT) and generate an inspection report."""
    content = await file.read()
    try:
        text = extract_text(content, file.filename)
        text = normalise(text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    req = InspectRequest(
        raw_observations=text,
        site_name=site_name,
        inspection_date=inspection_date,
        inspector_name=inspector_name
    )
    try:
        result = inspection.run(req)
        log_event("inspect_file", {"filename": file.filename})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
