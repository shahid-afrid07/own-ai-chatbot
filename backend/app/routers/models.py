from fastapi import APIRouter

from ..config import settings
from ..services.ollama_service import ollama

router = APIRouter(prefix="/api", tags=["models"])


@router.get("/models")
async def models() -> dict:
    names = await ollama.list_models()
    default = settings.default_model if settings.default_model in names else (names[0] if names else None)
    return {"models": names, "default": default}
