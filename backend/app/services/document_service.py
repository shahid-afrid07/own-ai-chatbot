import json
import logging
import re
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from ..config import settings
from ..database import connect_db, utc_now
from ..utils.chunking import chunk_sections
from ..utils.text_extraction import extract_sections
from .ollama_service import ollama


logger = logging.getLogger(__name__)


def list_documents() -> list[dict]:
    with connect_db() as db:
        rows = db.execute(
            "SELECT id, filename, file_type, created_at FROM documents ORDER BY created_at DESC"
        ).fetchall()
    return [dict(row) for row in rows]


async def create_document(upload: UploadFile) -> dict:
    original_name = Path(upload.filename or "").name.strip()
    if not original_name:
        raise HTTPException(status_code=400, detail="Choose a file to upload.")
    extension = Path(original_name).suffix.lower()
    if extension not in {".txt", ".md", ".pdf"}:
        raise HTTPException(status_code=415, detail="Upload a PDF, TXT, or Markdown file.")
    content = await upload.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Files must be smaller than {settings.max_upload_mb} MB.")
    sections = extract_sections(original_name, content)
    chunks = chunk_sections(sections)
    if not chunks:
        raise HTTPException(status_code=422, detail="No readable text was found in this file.")

    document_id = str(uuid.uuid4())
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", original_name).strip("._") or f"document{extension}"
    stored_filename = f"{document_id}_{safe_name}"
    destination = settings.upload_dir / stored_filename
    destination.write_bytes(content)

    embeddings: list[list[float] | None] = [None] * len(chunks)
    if settings.embedding_model:
        try:
            installed = await ollama.list_models()
            if settings.embedding_model in installed:
                batch_size = 32
                for start in range(0, len(chunks), batch_size):
                    batch = chunks[start:start + batch_size]
                    embeddings[start:start + len(batch)] = await ollama.embed([chunk[2] for chunk in batch])
        except Exception as exc:
            logger.info("Using keyword retrieval for %s: %s", original_name, exc)

    created_at = utc_now()
    try:
        with connect_db() as db:
            db.execute(
                "INSERT INTO documents (id, filename, file_type, created_at, stored_filename) VALUES (?, ?, ?, ?, ?)",
                (document_id, original_name, extension.lstrip("."), created_at, stored_filename),
            )
            db.executemany(
                """INSERT INTO document_chunks
                   (id, document_id, chunk_index, text, page_or_section, embedding)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                [
                    (
                        str(uuid.uuid4()),
                        document_id,
                        index,
                        text,
                        label,
                        json.dumps(embeddings[index]) if embeddings[index] is not None else None,
                    )
                    for index, label, text in chunks
                ],
            )
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return {"id": document_id, "filename": original_name, "file_type": extension.lstrip("."), "created_at": created_at}


def delete_document(document_id: str) -> None:
    with connect_db() as db:
        row = db.execute("SELECT stored_filename FROM documents WHERE id = ?", (document_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Document not found.")
        db.execute("DELETE FROM documents WHERE id = ?", (document_id,))
    if row["stored_filename"]:
        path = (settings.upload_dir / row["stored_filename"]).resolve()
        if path.parent == settings.upload_dir.resolve():
            path.unlink(missing_ok=True)
