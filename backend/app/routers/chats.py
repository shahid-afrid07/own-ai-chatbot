from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import StreamingResponse

from ..schemas.chat import ChatCreated, ChatSummary, MessageCreate, MessageResponse
from ..services import chat_service
from ..services.ollama_service import get_model_service

router = APIRouter(prefix="/api/chats", tags=["chats"])


@router.get("", response_model=list[ChatSummary])
async def list_chats() -> list[dict]:
    return chat_service.list_chats()


@router.post("", response_model=ChatCreated, status_code=201)
async def create_chat() -> dict:
    return chat_service.create_chat()


@router.get("/{chat_id}", response_model=list[MessageResponse])
async def get_chat(chat_id: str) -> list[dict]:
    if not chat_service.chat_exists(chat_id):
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return chat_service.get_messages(chat_id)


@router.delete("/{chat_id}", status_code=204)
async def delete_chat(chat_id: str) -> Response:
    if not chat_service.delete_chat(chat_id):
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return Response(status_code=204)


@router.post("/{chat_id}/messages")
async def send_message(chat_id: str, payload: MessageCreate) -> StreamingResponse:
    if not chat_service.chat_exists(chat_id):
        raise HTTPException(status_code=404, detail="Conversation not found.")
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=422, detail="Write a message before sending.")
    await get_model_service().require_model(payload.model)
    chat_service.save_user_message(chat_id, content)
    return StreamingResponse(
        chat_service.stream_assistant_reply(chat_id, payload.model, content),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
