from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.modules import classifier
from backend.models.schemas import ClassifyRequest, ClassifyResponse
from backend.pipeline.preprocessor import extract_text, normalise
from backend.utils.audit_logger import log_event

router = APIRouter(tags=["Classification"])


@router.post("/classify", response_model=ClassifyResponse)
async def classify_case(request: ClassifyRequest):
    """Classify SAE severity and check for duplicates."""
    try:
        result = classifier.run(request)
        log_event("classify", {"severity": result.severity, "is_duplicate": result.is_duplicate})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/classify/file", response_model=ClassifyResponse)
async def classify_file(
    file: UploadFile = File(...),
    check_duplicate: bool = True
):
    """Upload a file and classify its SAE severity."""
    content = await file.read()
    try:
        text = extract_text(content, file.filename)
        text = normalise(text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    req = ClassifyRequest(text=text, check_duplicate=check_duplicate)
    try:
        result = classifier.run(req)
        log_event("classify_file", {"filename": file.filename, "severity": result.severity})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
