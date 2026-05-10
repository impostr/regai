"""
Pre-processing pipeline: handles PDF, DOCX, image, audio inputs.
Returns plain normalised text ready for any module.
"""
import re
import time

_whisper_model = None


def get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        import whisper
        from backend.config import settings
        _whisper_model = whisper.load_model(settings.whisper_model)
    return _whisper_model


def extract_text(file_bytes: bytes, filename: str) -> str:
    """Route file to correct extractor based on extension."""
    ext = filename.lower().rsplit(".", 1)[-1]

    if ext == "pdf":
        return _extract_pdf(file_bytes)
    elif ext in ("docx", "doc"):
        return _extract_docx(file_bytes)
    elif ext in ("png", "jpg", "jpeg", "tiff", "bmp"):
        return _extract_image_ocr(file_bytes)
    elif ext in ("mp3", "wav", "m4a", "mp4"):
        return _extract_audio(file_bytes, filename)
    elif ext == "txt":
        return file_bytes.decode("utf-8", errors="ignore")
    else:
        raise ValueError(f"Unsupported file type: .{ext}")


def _extract_pdf(file_bytes: bytes) -> str:
    import fitz
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = [page.get_text("text") for page in doc]
    return "\n\n".join(pages).strip()


def _extract_docx(file_bytes: bytes) -> str:
    import io
    from docx import Document as DocxDoc
    doc = DocxDoc(io.BytesIO(file_bytes))
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())


def _extract_image_ocr(file_bytes: bytes) -> str:
    import io
    import pytesseract
    from PIL import Image
    image = Image.open(io.BytesIO(file_bytes))
    return pytesseract.image_to_string(image)


def _extract_audio(file_bytes: bytes, filename: str) -> str:
    import tempfile
    import os
    model = get_whisper_model()
    with tempfile.NamedTemporaryFile(suffix=f".{filename.rsplit('.', 1)[-1]}", delete=False) as f:
        f.write(file_bytes)
        tmp_path = f.name
    try:
        result = model.transcribe(tmp_path)
        return result["text"]
    finally:
        os.unlink(tmp_path)


def normalise(text: str) -> str:
    """Basic text normalisation: strip extra whitespace, fix encoding artifacts."""
    text = re.sub(r'\s+', ' ', text)
    text = text.replace('\x00', '').strip()
    return text
