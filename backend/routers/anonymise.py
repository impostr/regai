from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.modules import anonymiser
from backend.models.schemas import AnonymiseRequest, AnonymiseResponse
from backend.pipeline.preprocessor import extract_text, normalise
from backend.utils.audit_logger import log_event

router = APIRouter(tags=["Anonymisation"])


@router.post("/anonymise", response_model=AnonymiseResponse)
async def anonymise_text(request: AnonymiseRequest):
    """Anonymise PII/PHI in text. Two-step: pseudonymisation → irreversible anonymisation."""
    try:
        result = anonymiser.run(request)
        log_event("anonymise", {"entity_count": result.entity_count})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/anonymise/file", response_model=AnonymiseResponse)
async def anonymise_file(
    file: UploadFile = File(...),
    mode: str = "both"
):
    """Upload a file (PDF, DOCX, image, TXT) and anonymise its content."""
    content = await file.read()
    try:
        text = extract_text(content, file.filename)
        text = normalise(text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    req = AnonymiseRequest(text=text, mode=mode)
    try:
        result = anonymiser.run(req)
        log_event("anonymise_file", {"filename": file.filename, "entity_count": result.entity_count})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
