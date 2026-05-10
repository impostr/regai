from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.modules import summariser
from backend.models.schemas import SummariseRequest, SummariseResponse
from backend.pipeline.preprocessor import extract_text, normalise
from backend.utils.audit_logger import log_event

router = APIRouter(tags=["Summarisation"])


@router.post("/summarise", response_model=SummariseResponse)
async def summarise_text(request: SummariseRequest):
    """Summarise regulatory document text."""
    try:
        result = summariser.run(request)
        log_event("summarise", {"source_type": request.source_type, "word_count": result.word_count})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/summarise/file", response_model=SummariseResponse)
async def summarise_file(
    file: UploadFile = File(...),
    source_type: str = "sae_narration",
    max_words: int = 200
):
    """Upload a file and summarise its content."""
    content = await file.read()
    try:
        text = extract_text(content, file.filename)
        text = normalise(text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    req = SummariseRequest(text=text, source_type=source_type, max_words=max_words)
    try:
        result = summariser.run(req)
        log_event("summarise_file", {"filename": file.filename, "source_type": source_type})
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
