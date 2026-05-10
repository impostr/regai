"""PDF text extraction helpers."""


def extract_pdf_text(file_bytes: bytes) -> str:
    import fitz
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    return "\n\n".join(page.get_text("text") for page in doc).strip()


def extract_pdf_metadata(file_bytes: bytes) -> dict:
    import fitz
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    return {
        "page_count": len(doc),
        "metadata": doc.metadata,
    }
