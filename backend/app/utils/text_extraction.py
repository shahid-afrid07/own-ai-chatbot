import io
import re
from pathlib import Path

from fastapi import HTTPException
from pypdf import PdfReader


SUPPORTED_EXTENSIONS = {".txt", ".md", ".pdf"}


def extract_sections(filename: str, content: bytes) -> list[tuple[str, str]]:
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Upload a PDF, TXT, or Markdown file.")
    if extension == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(content))
            if reader.is_encrypted:
                raise HTTPException(status_code=422, detail="Encrypted PDFs aren't supported.")
            sections = [(f"Page {number}", page.extract_text() or "") for number, page in enumerate(reader.pages, 1)]
        except Exception as exc:
            if isinstance(exc, HTTPException):
                raise
            raise HTTPException(status_code=422, detail="This PDF couldn't be read. Try a text-based PDF.") from exc
        return sections
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=422, detail="This file must contain UTF-8 text.") from exc
    if extension == ".md":
        matches = list(re.finditer(r"(?m)^#{1,6}\s+(.+?)\s*$", text))
        if matches:
            sections: list[tuple[str, str]] = []
            if text[:matches[0].start()].strip():
                sections.append(("Introduction", text[:matches[0].start()]))
            for index, match in enumerate(matches):
                end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
                sections.append((match.group(1).strip(), text[match.end():end]))
            return sections
    return [("Document", text)]
