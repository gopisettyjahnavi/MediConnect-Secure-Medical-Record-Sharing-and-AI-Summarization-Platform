import io
from typing import Tuple

from app.config import settings


def _configure_tesseract():
    import pytesseract

    if settings.TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
    return pytesseract


def extract_text_from_bytes(
    file_bytes: bytes, content_type: str, filename: str
) -> Tuple[str, str]:
    """
    Extract text from PDF (PyMuPDF + Tesseract OCR fallback for scanned pages),
    images (Tesseract OCR), or plain text files.
    Returns (extracted_text, ocr_engine_label).
    """
    lower_name = (filename or "").lower()
    ctype = (content_type or "").lower()

    # Plain text / markdown
    if ctype.startswith("text/") or lower_name.endswith((".txt", ".md", ".csv")):
        return file_bytes.decode("utf-8", errors="ignore").strip(), "plaintext"

    # PDF via PyMuPDF (fitz)
    if ctype == "application/pdf" or lower_name.endswith(".pdf"):
        try:
            import fitz  # PyMuPDF

            doc = fitz.open(stream=file_bytes, filetype="pdf")
            extracted_pages = []
            used_ocr = False

            for page in doc:
                page_text = (page.get_text("text") or "").strip()
                if len(page_text) >= 40:
                    extracted_pages.append(page_text)
                else:
                    # Likely a scanned PDF page -> render image & run Tesseract OCR
                    try:
                        from PIL import Image

                        pytesseract = _configure_tesseract()
                        pix = page.get_pixmap(dpi=220)
                        img = Image.open(io.BytesIO(pix.tobytes("png")))
                        ocr_text = pytesseract.image_to_string(img).strip()
                        if ocr_text:
                            extracted_pages.append(ocr_text)
                            used_ocr = True
                    except Exception:
                        if page_text:
                            extracted_pages.append(page_text)

            doc.close()
            full_text = "\n\n".join(extracted_pages).strip()
            engine = "pymupdf+tesseract" if used_ocr else "pymupdf"
            if full_text:
                return full_text, engine
            return (
                "No readable text was extracted from this PDF. "
                "Install Tesseract OCR for scanned PDFs.",
                "pymupdf-empty",
            )
        except Exception as exc:
            return (
                f"PDF extraction unavailable ({exc}). Install PyMuPDF and Tesseract OCR.",
                "ocr-unavailable",
            )

    # Images via Pillow + Tesseract OCR
    if ctype.startswith("image/") or lower_name.endswith(
        (".png", ".jpg", ".jpeg", ".webp", ".tiff", ".bmp")
    ):
        try:
            from PIL import Image

            pytesseract = _configure_tesseract()
            image = Image.open(io.BytesIO(file_bytes))
            text = pytesseract.image_to_string(image).strip()
            if text:
                return text, "tesseract"
            return "No text detected in image.", "tesseract-empty"
        except Exception as exc:
            return (
                f"Image OCR unavailable ({exc}). Ensure Tesseract OCR is installed "
                "and TESSERACT_CMD is configured in backend/.env.",
                "tesseract-unavailable",
            )

    return "Unsupported file format for OCR extraction.", "unsupported"
