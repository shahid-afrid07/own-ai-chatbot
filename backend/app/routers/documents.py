from fastapi import APIRouter, File, Response, UploadFile, status

from ..schemas.document import DocumentResponse
from ..services.document_service import create_document, delete_document, list_documents

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=list[DocumentResponse])
async def get_documents() -> list[dict]:
    return list_documents()


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(file: UploadFile = File(...)) -> dict:
    try:
        return await create_document(file)
    finally:
        await file.close()


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_document(document_id: str) -> Response:
    delete_document(document_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
