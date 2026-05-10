from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.modules import completeness as comp_module
from backend.models.schemas import (
    CompletenessRequest, CompletenessResponse,
    CompareRequest, CompareResponse
)
from backend.pipeline.preprocessor import extract_text, normalise
from backend.utils.audit_logger import log_event

router = APIRouter(tags=["Completeness"])


@router.post("/completeness", response_model=CompletenessResponse)
async def check_completeness(request: CompletenessRequest):
    """Check completeness of a regulatory document."""
    try:
        result = comp_module.check_completeness(request)
        log_event("completeness", {
            "document_type": request.document_type,
            "completeness_score": result.completeness_score
        })
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/completeness/file", response_model=CompletenessResponse)
async def check_completeness_file(
    file: UploadFile = File(...),
    document_type: str = "sae_report"
):
    """Upload a file and check its completeness."""
    content = await file.read()
    try:
        text = extract_text(content, file.filename)
        text = normalise(text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    req = CompletenessRequest(text=text, document_type=document_type)
    try:
        result = comp_module.check_completeness(req)
        log_event("completeness_file", {"filename": file.filename})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/compare", response_model=CompareResponse)
async def compare_documents(request: CompareRequest):
    """Compare two document versions and identify changes."""
    try:
        result = comp_module.compare_documents(request)
        log_event("compare", {
            "document_type": request.document_type,
            "total_changes": result.total_changes
        })
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
